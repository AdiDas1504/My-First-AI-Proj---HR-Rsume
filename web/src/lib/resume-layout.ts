import type { ExperienceItem } from "./types";

/** Shared layout helpers for the resume preview and the Word export. */

const MILITARY_RE = /צה["״']?ל|צבא|שירות לאומי|שירות צבאי|מילואים|\bIDF\b|military|national service/i;

/** Military / national service goes in its own section, as Israeli resumes usually do. */
export function isMilitary(e: Pick<ExperienceItem, "organization" | "title"> & { military?: boolean }): boolean {
  return Boolean(e.military) || MILITARY_RE.test(`${e.organization} ${e.title}`);
}

/**
 * Splits skills into soft/professional skills and tools. Tools and software are
 * written in Latin script in Israeli resumes (Excel, SAP, Power BI), so that is
 * the signal; it works for English resumes too because of the known-tools list.
 */
const KNOWN_TOOLS = /excel|word|powerpoint|outlook|office|sap|salesforce|jira|monday|power ?bi|tableau|sql|python|figma|photoshop|autocad|erp|crm|google|notion|slack|microsoft|java|javascript|react|node|aws|azure|ai\b/i;

export function splitSkills(skills: string[], language: "he" | "en"): { skills: string[]; tools: string[] } {
  const tools: string[] = [];
  const rest: string[] = [];
  for (const s of skills) {
    const latin = /[a-z]/i.test(s);
    const isTool = language === "he" ? latin : KNOWN_TOOLS.test(s);
    (isTool ? tools : rest).push(s);
  }
  return { skills: rest, tools };
}

/* ---------- order: the current role first, then the earlier ones ---------- */

const MONTHS: [RegExp, number][] = [
  [/jan|ינו/i, 1], [/feb|פבר/i, 2], [/mar|מרץ|מרס/i, 3], [/apr|אפר/i, 4], [/may|מאי/i, 5], [/jun|יונ/i, 6],
  [/jul|יול/i, 7], [/aug|אוג/i, 8], [/sep|ספט/i, 9], [/oct|אוק/i, 10], [/nov|נוב/i, 11], [/dec|דצמ/i, 12],
];
const ONGOING = /^\s*$|היום|present|current|now|עד היום|כיום/i;

/** A date like "May 2026", "05/2026" or "2026" as a sortable number (year * 12 + month). */
export function dateValue(text: string): number | null {
  const year = text.match(/(19|20)\d\d/);
  if (!year) return null;
  const numeric = text.match(/\b(\d{1,2})[./-](?:19|20)\d\d/);
  const named = MONTHS.find(([re]) => re.test(text));
  const month = numeric ? Number(numeric[1]) : named ? named[1] : 0;
  return Number(year[0]) * 12 + month;
}

/**
 * Reverse-chronological order, as resumes are read: an ongoing role first, then
 * by end date and start date, newest first. Military service keeps its own section.
 */
export function sortExperience<T extends { start: string; end: string }>(items: T[]): T[] {
  const key = (e: T) => {
    const ongoing = ONGOING.test(e.end) && dateValue(e.start) !== null;
    const end = ongoing ? Number.MAX_SAFE_INTEGER : (dateValue(e.end) ?? dateValue(e.start) ?? 0);
    return [end, dateValue(e.start) ?? 0] as const;
  };
  return items
    .map((e, i) => ({ e, i, k: key(e) }))
    .sort((a, b) => b.k[0] - a.k[0] || b.k[1] - a.k[1] || a.i - b.i)
    .map((x) => x.e);
}

/**
 * Key-figure boxes only when they say something: a real number in each value,
 * and at least two of them. Otherwise the role shows no boxes.
 */
export function usefulHighlights(h: { value: string; label: string }[] | undefined): { value: string; label: string }[] {
  const good = (h ?? []).filter((x) => /\d/.test(x.value) && x.value.trim().length <= 9 && x.label.trim());
  return good.length >= 2 ? good.slice(0, 3) : [];
}
