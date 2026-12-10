import "server-only";
import { z } from "zod";
import { runLanguageGuard, runPlanRevision, runRescore, runRevise } from "./ai";
import { designOf } from "./resume-design";
import { applyPatch, flattenResume } from "./resume-patch";
import { resumeToText } from "./builder";
import { keywordMatch } from "./keywords";
import { fitOnePage } from "./one-page";
import { polishResume } from "./polish";
import { UserError } from "./errors";
import { checkHonesty, dropUnsourcedFigures, dropUnsupportedSkills } from "./honesty";
import { keepEverything, normalizeLanguages } from "./resume-facts";
import type { Analysis, HonestyFlag, TailoredResume } from "./types";

export const reviseBodySchema = z.object({ instruction: z.string().trim().min(3).max(2000) });

export function parseReviseBody(body: unknown): string {
  const parsed = reviseBodySchema.safeParse(body);
  if (!parsed.success) throw new UserError("כתבו בכמה מילים מה לתקן או להוסיף (עד 2000 תווים).");
  return parsed.data.instruction;
}

export type ReviseResult = {
  resume: TailoredResume;
  honestyFlags: HonestyFlag[];
  changeLog: string[];
  source: string;
  scoreAfter: number | null;
  keywordsAfter: number | null;
  /** Set when the request was unclear: nothing changed, the candidate is asked this. */
  question?: string;
};

/**
 * One revision round, shared by tailored documents and built resumes. A cheap
 * planner reads the request first: most requests become a few targeted edits;
 * only broad ones get a full rewrite; design requests change the design; an
 * unclear request gets one clarifying question instead of a wrong guess.
 * What the candidate wrote becomes part of the honesty source; nothing they
 * wrote earlier is dropped unless they asked for it.
 */
export async function reviseResume(
  current: TailoredResume,
  instruction: string,
  source: string,
  jobTitle: string,
  analysis?: Analysis,
): Promise<ReviseResult> {
  const plan = await runPlanRevision(current, instruction, { jobTitle }).catch((err) => {
    console.error("Revision planner failed, rewriting", (err as Error).message);
    return null;
  });
  const keep = { scoreAfter: analysis?.scoreAfter ?? null, keywordsAfter: analysis?.keywordsAfter ?? null };

  if (plan?.kind === "clarify" && plan.question.trim()) {
    return { resume: current, honestyFlags: checkHonesty(current, source), changeLog: [], source, ...keep, question: plan.question.trim() };
  }
  if (plan?.kind === "design") {
    const design = { ...designOf(current), ...Object.fromEntries(Object.entries(plan.design).filter(([, v]) => v !== undefined)) };
    const changeLog = plan.changeLog.length ? plan.changeLog : ["עדכנו את העיצוב לפי הבקשה."];
    const resume = { ...current, design };
    return { resume, honestyFlags: checkHonesty(resume, source), changeLog, source, ...keep };
  }

  const nextSource = `${source}\n\nבקשת תיקון של המועמד:\n${instruction}`;
  let written: TailoredResume;
  let removedOnRequest: string[] = [];
  let changeLog: string[];
  if (plan?.kind === "patch" && plan.ops.length) {
    // Values the candidate asked to remove must not be put back.
    removedOnRequest = plan.ops
      .filter((o) => o.op === "remove")
      .map((o) => flattenResume(current).split("\n").find((l) => l.startsWith(`${o.target}: `))?.slice(o.target.length + 2) ?? "")
      .filter(Boolean);
    const patched = applyPatch(current, plan.ops);
    if (patched.ignored.length) console.error("Patch ops ignored", patched.ignored);
    written = patched.resume;
    changeLog = plan.changeLog;
  } else {
    const out = await runRevise(current, instruction, { jobTitle });
    written = out.resume;
    removedOnRequest = out.removedOnRequest;
    changeLog = out.changeLog;
  }

  const { resume: checked, dropped } = dropUnsupportedSkills(written, nextSource);
  const kept = keepEverything(checked, current, { removed: removedOnRequest });
  const guarded = polishResume(await runLanguageGuard({ ...kept.resume, language: current.language }));
  const fit = await fitOnePage({ ...dropUnsourcedFigures(guarded, nextSource), languages: normalizeLanguages(guarded.languages, guarded.language), design: current.design }, current);
  const resume = fit.resume;
  // The score of the revised resume, against the same requirements (tailored resumes only).
  const scoreAfter = analysis
    ? await runRescore(resume, { ...analysis, score: Math.max(analysis.score, analysis.scoreAfter ?? 0) }).catch(() => null)
    : null;
  if (kept.restored.length) changeLog.push(`השארנו פריטים שכתבת ושלא ביקשת למחוק: ${kept.restored.join(", ")}`);
  if (fit.shortened) changeLog.push("קיצרנו את הניסוח כדי שקורות החיים יישארו בעמוד אחד.");
  if (dropped.length) changeLog.push(`לא הכנסנו לכישורים: ${dropped.join(", ")}, כי לא מצאנו לזה בסיס. אם זה נכון, כתבו את זה בבקשה הבאה.`);
  const keywordsAfter = analysis?.keywords?.length ? keywordMatch(analysis.keywords, resumeToText(resume)).percent : null;
  return { resume, honestyFlags: checkHonesty(resume, nextSource), changeLog, source: nextSource, scoreAfter, keywordsAfter };
}
