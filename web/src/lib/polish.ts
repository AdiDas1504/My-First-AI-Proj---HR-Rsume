import type { TailoredResume } from "./types";

/**
 * A last, deterministic pass over every sentence of a resume, so it never shows
 * the marks that make text look machine-written: "~", ";", long dashes and
 * arrows. In Hebrew it also removes a comma before "ו". Date ranges and the
 * "Language – Level" format keep their short dash.
 */
export function polishText(text: string, lang: "he" | "en"): string {
  let t = text;
  // "~150" -> "about 150" / "כ-150"; any other tilde goes.
  t = t.replace(/~\s*(?=\d)/g, lang === "he" ? "כ-" : "about ");
  t = t.replace(/\s*~\s*/g, " ");
  // Arrows and bullets inside a sentence.
  t = t.replace(/\s*(?:→|⇒|->|=>|•)\s*/g, lang === "he" ? " ל" : " to ");
  // Long dashes between clauses become commas (a short dash between numbers is a range and stays).
  t = t.replace(/\s*—\s*/g, ", ");
  t = t.replace(/(\D)\s+–\s+(?=\D)/g, "$1, ");
  // Semicolons: Hebrew "; ו" -> " ו"; otherwise a comma.
  t = t.replace(/\s*;\s*(?=ו)/g, " ");
  t = t.replace(/\s*;\s*/g, ", ");
  if (lang === "he") t = t.replace(/,\s+(?=ו[א-ת])/g, " ");
  return t.replace(/\s{2,}/g, " ").replace(/\s+([,.])/g, "$1").replace(/,\s*,/g, ",").trim();
}

export function polishResume(r: TailoredResume): TailoredResume {
  const p = (s: string) => polishText(s, r.language);
  return {
    ...r,
    summary: p(r.summary),
    experience: r.experience.map((e) => ({ ...e, title: p(e.title), bullets: e.bullets.map(p) })),
    education: r.education.map((e) => ({ ...e, degree: p(e.degree), details: p(e.details) })),
    skills: r.skills.map(p),
    certifications: r.certifications.map(p),
  };
}
