import "server-only";
import { z } from "zod";
import { runRevise } from "./ai";
import { UserError } from "./errors";
import { checkHonesty, dropUnsupportedSkills } from "./honesty";
import { keepEverything, normalizeLanguages } from "./resume-facts";
import type { HonestyFlag, TailoredResume } from "./types";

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
): Promise<{ resume: TailoredResume; honestyFlags: HonestyFlag[]; changeLog: string[]; source: string }> {
  const out = await runRevise(current, instruction, { jobTitle });
  const nextSource = `${source}\n\nבקשת תיקון של המועמד:\n${instruction}`;
  const { resume: checked, dropped } = dropUnsupportedSkills(out.resume, nextSource);
  const kept = keepEverything(checked, current, { removed: out.removedOnRequest });
  const resume = { ...kept.resume, languages: normalizeLanguages(kept.resume.languages, kept.resume.language), design: current.design };
  const changeLog = [...out.changeLog];
  if (kept.restored.length) changeLog.push(`השארנו פריטים שכתבת ושלא ביקשת למחוק: ${kept.restored.join(", ")}`);
  if (dropped.length) changeLog.push(`לא הכנסנו לכישורים: ${dropped.join(", ")}, כי לא מצאנו לזה בסיס. אם זה נכון, כתבו את זה בבקשה הבאה.`);
  return { resume, honestyFlags: checkHonesty(resume, nextSource), changeLog, source: nextSource };
}
