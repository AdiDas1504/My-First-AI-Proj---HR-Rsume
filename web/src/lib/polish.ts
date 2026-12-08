import { sortExperience, usefulHighlights } from "./resume-layout";
import type { TailoredResume } from "./types";

/**
 * A last, deterministic pass over every sentence of a resume, so it never shows
 * the marks that make text look machine-written: "~", ";", long dashes and
 * arrows. In Hebrew it also removes a comma before "ו". Date ranges and the
 * "Language – Level" format keep their short dash.
 */
export function polishText(text: string, lang: "he" | "en"): string {
  let t = text;
  // Hebrew typographic marks become plain ones: maqaf, gershayim, geresh.
  t = t.replace(/\u05BE/g, "-").replace(/\u05F4/g, '"').replace(/\u05F3/g, "'");
  // A date range takes a plain hyphen: "2022–2025" / "2022 — 2025" -> "2022 - 2025".
  t = t.replace(/(\d{4})\s*[–—]\s*(\d{4}|היום|today|present)/gi, "$1 - $2");
  // A middle dot used as a separator becomes a comma.
  t = t.replace(/\s+·\s+/g, ", ");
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

/** A bullet that opens with a short bold-style label ("Onboarding: built the process") starts with the action instead. */
export function dropLabel(bullet: string): string {
  const m = bullet.match(/^\s*([^:.,]{2,32}):\s+(\S.*)$/);
  if (!m || m[1].trim().split(/\s+/).length > 4 || /\d/.test(m[1])) return bullet;
  const rest = m[2];
  return /^[a-z]/.test(rest) ? rest[0].toUpperCase() + rest.slice(1) : rest;
}

/** At most this many skills: the ones that best match the job (the owner's rule). */
export const MAX_SKILLS = 6;

/** Word order and small joining words do not matter: "Onboarding וקליטת עובדים" = "קליטת עובדים ו-Onboarding". */
const normSkill = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .split(" ")
    .map((w) => w.replace(/^ו(?=[\u05d0-\u05ea]{2})/, ""))
    .filter((w) => w && !["and", "&", "ו"].includes(w))
    .sort()
    .join(" ");

/**
 * One skills list of 4-6 items: personal qualities join the same list, duplicates go,
 * and the list is cut to the most relevant (the writer's order), keeping any
 * skill in `priority` (ones the candidate approved).
 */
export function capSkills(r: TailoredResume, priority: string[] = []): TailoredResume {
  const all: string[] = [];
  // An item that packs two skills ("Service-oriented, works well under pressure") becomes two.
  const items = [...r.skills, ...(r.personalSkills ?? [])].flatMap((x) => x.split(/,\s+/));
  for (const x of items) {
    if (x.trim() && !all.some((y) => normSkill(y) === normSkill(x))) all.push(x.trim());
  }
  const wanted = priority.map(normSkill);
  const first = all.filter((x) => wanted.includes(normSkill(x)));
  const rest = all.filter((x) => !wanted.includes(normSkill(x)));
  // Approved skills keep their place; the rest fill up to the limit in the writer's order.
  const keep = new Set([...first, ...rest].slice(0, MAX_SKILLS));
  return { ...r, skills: all.filter((x) => keep.has(x)), personalSkills: [] };
}

/** A key figure's value is the number itself ("150", "1,000+"), never words around it. */
function figure(v: string): string {
  return v.replace(/^(about|around|approx\.?|over|כ-?|מעל|יותר מ-?)\s*/i, "").trim();
}

export function polishResume(r: TailoredResume, prioritySkills: string[] = []): TailoredResume {
  const p = (s: string) => polishText(s, r.language);
  return capSkills({
    ...r,
    headline: p(r.headline ?? ""),
    summary: p(r.summary),
    // The current role first, then the earlier ones (reverse chronological).
    experience: sortExperience(r.experience).map((e) => ({
      ...e,
      title: p(e.title),
      bullets: e.bullets.map(dropLabel).map(p),
      ...(e.companyNote ? { companyNote: p(e.companyNote) } : {}),
      ...(e.highlights ? { highlights: usefulHighlights(e.highlights.map((h) => ({ value: figure(h.value), label: p(h.label) }))) } : {}),
    })),
    education: r.education.map((e) => ({ ...e, degree: p(e.degree), details: p(e.details), ...(e.honors ? { honors: p(e.honors) } : {}) })),
    skills: r.skills.map(p),
    certifications: r.certifications.map(p),
    ...(r.personalSkills ? { personalSkills: r.personalSkills.map(p) } : {}),
    ...(r.unique ? { unique: p(r.unique) } : {}),
  }, prioritySkills);
}
