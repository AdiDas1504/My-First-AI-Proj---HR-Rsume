import "server-only";
import { z } from "zod";
import { runLanguageGuard, runRescore, runRevise } from "./ai";
import { resumeToText } from "./builder";
import { keywordMatch } from "./keywords";
import { fitOnePage } from "./one-page";
import { polishResume } from "./polish";
import { UserError } from "./errors";
import { checkHonesty, dropUnsupportedSkills } from "./honesty";
import { keepEverything, normalizeLanguages } from "./resume-facts";
import type { Analysis, HonestyFlag, TailoredResume } from "./types";

export const reviseBodySchema = z.object({ instruction: z.string().trim().min(3).max(2000) });

export function parseReviseBody(body: unknown): string {
  const parsed = reviseBodySchema.safeParse(body);
  if (!parsed.success) throw new UserError("כתבו בכמה מילים מה לתקן או להוסיף (עד 2000 תווים).");
  return parsed.data.instruction;
}

/**
 * One revision round, shared by tailored documents and built resumes. What the
 * candidate wrote becomes part of the honesty source; nothing they wrote earlier
 * is dropped unless they asked for it.
 */
export async function reviseResume(
  current: TailoredResume,
  instruction: string,
  source: string,
  jobTitle: string,
  analysis?: Analysis,
): Promise<{
  resume: TailoredResume;
  honestyFlags: HonestyFlag[];
  changeLog: string[];
  source: string;
  scoreAfter: number | null;
  keywordsAfter: number | null;
}> {
  const out = await runRevise(current, instruction, { jobTitle });
  const nextSource = `${source}\n\nבקשת תיקון של המועמד:\n${instruction}`;
  const { resume: checked, dropped } = dropUnsupportedSkills(out.resume, nextSource);
  const kept = keepEverything(checked, current, { removed: out.removedOnRequest });
  const guarded = polishResume(await runLanguageGuard({ ...kept.resume, language: current.language }));
  const fit = await fitOnePage({ ...guarded, languages: normalizeLanguages(guarded.languages, guarded.language), design: current.design }, current);
  const resume = fit.resume;
  // The score of the revised resume, against the same requirements (tailored resumes only).
  const scoreAfter = analysis
    ? await runRescore(resume, { ...analysis, score: Math.max(analysis.score, analysis.scoreAfter ?? 0) }).catch(() => null)
    : null;
  const changeLog = [...out.changeLog];
  if (kept.restored.length) changeLog.push(`השארנו פריטים שכתבת ושלא ביקשת למחוק: ${kept.restored.join(", ")}`);
  if (fit.shortened) changeLog.push("קיצרנו את הניסוח כדי שקורות החיים יישארו בעמוד אחד.");
  if (dropped.length) changeLog.push(`לא הכנסנו לכישורים: ${dropped.join(", ")}, כי לא מצאנו לזה בסיס. אם זה נכון, כתבו את זה בבקשה הבאה.`);
  const keywordsAfter = analysis?.keywords?.length ? keywordMatch(analysis.keywords, resumeToText(resume)).percent : null;
  return { resume, honestyFlags: checkHonesty(resume, nextSource), changeLog, source: nextSource, scoreAfter, keywordsAfter };
}
