import type { TailoredResume } from "./types";

/* ---------- languages: always one of four levels ---------- */

export type LanguageLevel = "native" | "fluent" | "professional" | "basic";
export const LANGUAGE_LEVELS: LanguageLevel[] = ["native", "fluent", "professional", "basic"];
export const LEVEL_LABEL: Record<"he" | "en", Record<LanguageLevel, string>> = {
  he: { native: "שפת אם", fluent: "שוטפת", professional: "מקצועית", basic: "בסיסית" },
  en: { native: "Native", fluent: "Fluent", professional: "Professional", basic: "Basic" },
};

/** Maps the many ways people write a level onto the four allowed ones. */
const LEVEL_WORDS: [RegExp, LanguageLevel][] = [
  [/שפת[\s-]*אם|native|mother\s*tongue|first language|bilingual|דו[\s-]*לשוני/i, "native"],
  [/שוטפ|fluent|very\s*high|excellent|advanced|full professional|ברמה גבוהה מאוד|גבוהה מאוד|מצוינ|רמה גבוהה|high/i, "fluent"],
  [/מקצועית|professional|working|good|very good|טובה|ברמה טובה|conversational|שיחה/i, "professional"],
  [/בסיסית|basic|elementary|beginner|intermediate|בינונית|limited|מתחיל/i, "basic"],
];

export function levelFromText(text: string): LanguageLevel | null {
  for (const [re, level] of LEVEL_WORDS) if (re.test(text)) return level;
  return null;
}

/** "Hebrew - very high level" -> { name: "Hebrew", level: "fluent" }. */
export function parseLanguage(entry: string): { name: string; level: LanguageLevel | null } {
  const m = entry.match(/^\s*([^\-–—:(,|]+?)\s*(?:[-–—:|,]\s*|\(\s*)(.+?)\)?\s*$/);
  if (m) {
    const level = levelFromText(m[2]);
    if (level) return { name: m[1].trim(), level };
  }
  const level = levelFromText(entry);
  if (level) {
    const name = entry.replace(/[\-–—:|,(].*$/, "").trim();
    if (name && !levelFromText(name)) return { name, level };
  }
  return { name: entry.trim(), level: null };
}

export function formatLanguage(name: string, level: LanguageLevel | null, lang: "he" | "en"): string {
  return level ? `${name} - ${LEVEL_LABEL[lang][level]}` : name;
}

/** Writes every language with one of the four allowed levels (or none, if none was given). */
export function normalizeLanguages(languages: string[], lang: "he" | "en"): string[] {
  return languages.map((l) => {
    const { name, level } = parseLanguage(l);
    return formatLanguage(name, level, lang);
  });
}

/* ---------- details the candidate confirms before writing ---------- */

export type VerifiableField = {
  id: string;
  /** The entry it belongs to ("exp-0", "edu-1"); for a single item (skill, language, certification) its own id. */
  groupId: string;
  /** Section heading, e.g. the role's title and company. */
  group: string;
  label: string;
  value: string;
};

const range = (a: string, b: string) => [a, b || (a ? "היום" : "")].filter(Boolean).join(" - ");

/**
 * Every detail of the resume that the writer will rely on, in a stable order
 * with stable ids. Used by the review page and, on the server, to map the
 * candidate's corrections back to the exact detail (ids from the client are
 * never trusted beyond this list).
 */
export function verifiableFields(p: TailoredResume): VerifiableField[] {
  const out: VerifiableField[] = [];
  const add = (id: string, group: string, label: string, value: string) => {
    if (value && value.trim()) {
      const groupId = id.match(/^(exp-\d+|edu-\d+)/)?.[1] ?? (/^(skill|lang|cert)-\d+$/.test(id) ? id : "personal");
      out.push({ id, groupId, group, label, value: value.trim() });
    }
  };
  add("name", "פרטים אישיים", "שם", p.fullName);
  add("email", "פרטים אישיים", "אימייל", p.contact.email);
  add("phone", "פרטים אישיים", "טלפון", p.contact.phone);
  add("location", "פרטים אישיים", "מגורים", p.contact.location);
  p.experience.forEach((e, i) => {
    const group = [e.title, e.organization].filter(Boolean).join(" | ") || `תפקיד ${i + 1}`;
    add(`exp-${i}-title`, group, "תפקיד", e.title);
    add(`exp-${i}-org`, group, "מקום עבודה", e.organization);
    add(`exp-${i}-dates`, group, "תאריכים", range(e.start, e.end));
    add(`exp-${i}-scope`, group, "היקף משרה / שעות", e.scope ?? "");
    add(`exp-${i}-location`, group, "מיקום", e.location);
    if (e.bullets.length) add(`exp-${i}-bullets`, group, "מה עשית שם", e.bullets.join(" · "));
  });
  p.education.forEach((e, i) => {
    const group = [e.degree, e.institution].filter(Boolean).join(" | ") || `לימודים ${i + 1}`;
    add(`edu-${i}-degree`, group, "תואר / מסלול", e.degree);
    add(`edu-${i}-institution`, group, "מוסד", e.institution);
    add(`edu-${i}-status`, group, "סטטוס", e.status ?? "");
    add(`edu-${i}-dates`, group, "שנים / שנת סיום", range(e.start, e.end));
    add(`edu-${i}-details`, group, "פרטים", e.details);
  });
  p.skills.forEach((x, i) => add(`skill-${i}`, "כישורים וכלים", "כישור", x));
  p.languages.forEach((l, i) => add(`lang-${i}`, "שפות", "שפה ורמה", l));
  p.certifications.forEach((c, i) => add(`cert-${i}`, "הסמכות וקורסים", "הסמכה", c));
  return out;
}

/* ---------- the candidate's corrections ---------- */

function splitRange(v: string): { start: string; end: string } {
  const parts = v.split(/\s+[–—-]\s+|\s*[–—]\s*/).map((x) => x.trim());
  if (parts.length === 2) return { start: parts[0], end: /^(היום|today|present|now|עד היום)$/i.test(parts[1]) ? "" : parts[1] };
  return { start: v.trim(), end: "" };
}

/**
 * Applies the candidate's corrections to the extracted details. An empty value
 * clears the detail; a role or study whose name and place were both cleared,
 * and a cleared language or certification, are removed. Returns the corrected
 * details and the values that were removed (so the writer's output can drop them too).
 */
export function applyCorrections(
  profile: TailoredResume,
  fixes: Record<string, string>,
): { profile: TailoredResume; removed: string[] } {
  const p: TailoredResume = structuredClone(profile);
  const removed: string[] = [];
  const known = new Map(verifiableFields(profile).map((f) => [f.id, f]));
  const dropped = new Set<string>();
  for (const [id, raw] of Object.entries(fixes)) {
    // A whole role or study the candidate chose to remove.
    if (/^(exp|edu)-\d+$/.test(id) && !raw.trim()) {
      dropped.add(id);
      continue;
    }
    if (!known.has(id)) continue;
    const v = raw.trim();
    if (id === "name") p.fullName = v;
    else if (id === "email") p.contact.email = v;
    else if (id === "phone") p.contact.phone = v;
    else if (id === "location") p.contact.location = v;
    const m = id.match(/^(exp|edu|lang|cert|skill)-(\d+)(?:-(\w+))?$/);
    if (!m) continue;
    const i = Number(m[2]);
    const part = m[3];
    if (m[1] === "exp") {
      const e = p.experience[i];
      if (part === "title") e.title = v;
      if (part === "org") e.organization = v;
      if (part === "scope") e.scope = v;
      if (part === "location") e.location = v;
      if (part === "dates") Object.assign(e, splitRange(v));
      if (part === "bullets") e.bullets = v.split(/\s*[·•\n]\s*/).filter(Boolean);
    } else if (m[1] === "edu") {
      const e = p.education[i];
      if (part === "degree") e.degree = v;
      if (part === "institution") e.institution = v;
      if (part === "status") e.status = v;
      if (part === "details") e.details = v;
      if (part === "dates") Object.assign(e, splitRange(v));
    } else if (m[1] === "lang") {
      if (!v) removed.push(p.languages[i]);
      p.languages[i] = v;
    } else if (m[1] === "cert") {
      if (!v) removed.push(p.certifications[i]);
      p.certifications[i] = v;
    } else if (m[1] === "skill") {
      if (!v) removed.push(p.skills[i]);
      p.skills[i] = v;
    }
  }
  p.skills = p.skills.filter(Boolean);
  p.languages = normalizeLanguages(p.languages.filter(Boolean), p.language);
  p.certifications = p.certifications.filter(Boolean);
  p.experience = p.experience.filter((e, i) => {
    const gone = dropped.has(`exp-${i}`) || (!e.title && !e.organization);
    if (gone) removed.push([profile.experience[i].title, profile.experience[i].organization].filter(Boolean).join(" | "));
    return !gone;
  });
  p.education = p.education.filter((e, i) => {
    const gone = dropped.has(`edu-${i}`) || (!e.degree && !e.institution);
    if (gone) removed.push([profile.education[i].degree, profile.education[i].institution].filter(Boolean).join(" | "));
    return !gone;
  });
  return { profile: p, removed: removed.filter(Boolean) };
}

/** Ids the candidate may send: every detail, and every whole role or study (to remove it). */
export function knownDetailIds(p: TailoredResume): Set<string> {
  return new Set([
    ...verifiableFields(p).map((f) => f.id),
    ...p.experience.map((_, i) => `exp-${i}`),
    ...p.education.map((_, i) => `edu-${i}`),
  ]);
}

/** The corrections as plain text: candidate facts for the writer and the honesty check. */
export function correctionsToSource(corrections: { label: string; original: string; value: string }[]): string {
  if (!corrections.length) return "";
  return `תיקוני המועמד לפרטים בקורות החיים (גוברים על המקור):\n${corrections
    .map((c) => `- ${c.label}: לא "${c.original}"${c.value ? ` אלא "${c.value}"` : " (למחוק)"}`)
    .join("\n")}`;
}

/* ---------- never drop what the candidate wrote ---------- */

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
export const sameItem = (a: string, b: string) => {
  const x = norm(a);
  const y = norm(b);
  return x === y || (x.length >= 3 && y.length >= 3 && (x.includes(y) || y.includes(x)));
};

/**
 * The writer may reorder and rephrase, but never removes the candidate's own
 * skills, languages, certifications, roles or studies. Anything it dropped is
 * put back (a role as a short entry). `removed` are values the candidate asked
 * to delete; they are taken out of the result if the writer kept them.
 */
/** A high-school or matriculation entry. */
export const SCHOOL = /בגרות|תיכון|high school|matriculation|bagrut|12 שנות לימוד|12 years of schooling/i;
/** An academic degree or professional diploma. */
export const DEGREE = /תואר|B\.?A\b|B\.?Sc|M\.?A\b|M\.?Sc|MBA|Ph\.?D|Bachelor|Master|Doctor|הנדסאי|LL\.?B|B\.?Ed|M\.?Ed|דוקטורט/i;

/** Education entries that a degree makes unnecessary (high school, matriculation). */
export function schoolEntriesWithDegree(p: TailoredResume): number[] {
  const hasDegree = p.education.some((e) => DEGREE.test(e.degree) && !SCHOOL.test(`${e.degree} ${e.institution}`));
  if (!hasDegree) return [];
  return p.education.flatMap((e, i) => (SCHOOL.test(`${e.degree} ${e.institution}`) ? [i] : []));
}

export function keepEverything(
  result: TailoredResume,
  original: TailoredResume,
  opts: { removed?: string[]; extraSkills?: string[]; extraPersonal?: string[] } = {},
): { resume: TailoredResume; restored: string[] } {
  const removed = opts.removed ?? [];
  const isRemoved = (v: string) => removed.some((r) => sameItem(r, v));
  const restored: string[] = [];
  const out: TailoredResume = { ...result };

  const keepList = (field: "skills" | "certifications", wanted: string[]) => {
    const list = out[field].filter((x) => !isRemoved(x));
    // A trait the writer moved to the personal qualities is still there.
    const elsewhere = field === "skills" ? (out.personalSkills ?? []) : [];
    for (const item of wanted) {
      if (!item.trim() || isRemoved(item) || [...list, ...elsewhere].some((x) => sameItem(x, item))) continue;
      list.push(item);
      restored.push(item);
    }
    out[field] = list;
  };
  // Skills are not put back: the resume shows the 4-6 that best match the job (the owner's rule).
  // Only skills the candidate approved for this job are made sure of.
  keepList("skills", [...(opts.extraSkills ?? []), ...(opts.extraPersonal ?? [])]);
  keepList("certifications", original.certifications);

  const langs = out.languages.filter((x) => !isRemoved(x));
  for (const l of original.languages) {
    if (isRemoved(l)) continue;
    const name = parseLanguage(l).name;
    if (!langs.some((x) => sameItem(parseLanguage(x).name, name))) {
      langs.push(l);
      restored.push(l);
    }
  }
  out.languages = normalizeLanguages(langs, out.language);

  const exp = out.experience.filter((x) => !isRemoved([x.title, x.organization].filter(Boolean).join(" | ")));
  for (const e of original.experience) {
    if (isRemoved([e.title, e.organization].filter(Boolean).join(" | ")) || (e.organization && isRemoved(e.organization))) continue;
    // Same place, or the same dates (dates read the same in Hebrew and English).
    const found = exp.some(
      (x) =>
        (e.organization && sameItem(x.organization, e.organization)) ||
        (!e.organization && sameItem(x.title, e.title)) ||
        (e.start && x.start === e.start && x.end === e.end),
    );
    if (!found) {
      exp.push({ ...e, bullets: e.bullets.slice(0, 1) });
      restored.push([e.title, e.organization].filter(Boolean).join(" | "));
    }
  }
  out.experience = exp;

  const edu = [...out.education];
  for (const e of original.education) {
    if (isRemoved([e.degree, e.institution].filter(Boolean).join(" | ")) || (e.degree && isRemoved(e.degree))) continue;
    // Found as its own entry, or merged into a degree's details (e.g. a mentoring program under the B.A.).
    const found = edu.some(
      (x) =>
        (e.institution && sameItem(x.institution, e.institution)) ||
        (e.degree && sameItem(x.degree, e.degree)) ||
        (e.degree && x.details && sameItem(x.details, e.degree)) ||
        (e.start && x.start === e.start && x.end === e.end && sameItem(x.degree, e.degree)),
    );
    if (!found) {
      edu.push(e);
      restored.push([e.degree, e.institution].filter(Boolean).join(" | "));
    }
  }
  out.education = edu;

  return { resume: out, restored };
}
