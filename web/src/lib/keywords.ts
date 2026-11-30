import { forms, resumeIndex, tokens } from "./evidence";

/**
 * How many of the posting's keywords appear in a resume, the way applicant
 * tracking systems (ATS) and recruiters scan for them. Literal matching, with
 * Hebrew prefixes and simple English endings tolerated. The tailored resume
 * uses the posting's words only for what the candidate really has, so this
 * rises honestly.
 */
export type KeywordMatch = { percent: number; found: string[]; missing: string[] };

const STOP = new Set(["and", "or", "of", "the", "in", "for", "to", "with", "a", "an", "של", "עם", "או", "את", "על", "ב", "ל"]);

function englishVariants(w: string): string[] {
  const out = [w];
  if (/^[a-z]{4,}$/.test(w)) {
    out.push(w.replace(/(?:ing|ed|es|s)$/, ""));
    if (w.endsWith("ment")) out.push(w.slice(0, -4));
  }
  return out;
}

export function keywordFound(keyword: string, index: Set<string>, text: string): boolean {
  const phrase = keyword.trim().toLowerCase();
  if (!phrase) return false;
  if (text.toLowerCase().includes(phrase)) return true;
  const words = tokens(phrase).filter((w) => !STOP.has(w));
  if (!words.length) return false;
  const stems = [...index].flatMap((t) => englishVariants(t));
  const stemSet = new Set(stems);
  return words.every((w) => forms(w).some((f) => index.has(f)) || englishVariants(w).some((v) => v.length >= 3 && stemSet.has(v)));
}

export function keywordMatch(keywords: string[], text: string): KeywordMatch {
  const list = [...new Set(keywords.map((k) => k.trim()).filter(Boolean))];
  if (!list.length) return { percent: 0, found: [], missing: [] };
  const index = resumeIndex(text);
  const found = list.filter((k) => keywordFound(k, index, text));
  return { percent: Math.round((found.length / list.length) * 100), found, missing: list.filter((k) => !found.includes(k)) };
}
