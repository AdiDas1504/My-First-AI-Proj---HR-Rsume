import type { TailoredResume } from "./types";

/**
 * Small, targeted edits to a resume: the cheap way to apply a revision.
 * The model sees every editable line with its address and answers with a few
 * operations instead of rewriting the whole resume.
 *
 * Addresses: summary, headline, unique, fullName,
 * experience[i].title | organization | location | start | end | scope | companyNote,
 * experience[i].bullets[j], education[i].degree | institution | start | end | details | status | honors,
 * skills[j], languages[j], certifications[j].
 * Lists accept "append" (to experience[i].bullets, skills, languages, certifications)
 * and "remove" (of a list item).
 */
export type PatchOp = { op: "set" | "append" | "remove"; target: string; value: string };

const ENTRY_FIELDS = {
  experience: ["title", "organization", "location", "start", "end", "scope", "companyNote"],
  education: ["degree", "institution", "start", "end", "details", "status", "honors"],
} as const;

/** Every editable line of the resume with its address, for the model to read. */
export function flattenResume(r: TailoredResume): string {
  const out: string[] = [];
  const line = (target: string, value: string | undefined) => out.push(`${target}: ${value ?? ""}`);
  line("fullName", r.fullName);
  line("headline", r.headline);
  line("summary", r.summary);
  r.experience.forEach((e, i) => {
    for (const f of ENTRY_FIELDS.experience) line(`experience[${i}].${f}`, (e as Record<string, unknown>)[f] as string);
    e.bullets.forEach((b, j) => line(`experience[${i}].bullets[${j}]`, b));
  });
  r.education.forEach((e, i) => {
    for (const f of ENTRY_FIELDS.education) line(`education[${i}].${f}`, (e as Record<string, unknown>)[f] as string);
  });
  r.skills.forEach((x, j) => line(`skills[${j}]`, x));
  r.languages.forEach((x, j) => line(`languages[${j}]`, x));
  r.certifications.forEach((x, j) => line(`certifications[${j}]`, x));
  line("unique", r.unique);
  return out.join("\n");
}

/**
 * Applies the operations; anything with an unknown address is ignored (and
 * reported), so a confused answer can never corrupt the resume.
 */
export function applyPatch(r: TailoredResume, ops: PatchOp[]): { resume: TailoredResume; applied: number; ignored: string[] } {
  const out: TailoredResume = structuredClone(r);
  const ignored: string[] = [];
  const removals: { list: string[]; index: number }[] = [];
  let applied = 0;
  /** One edit on a list; false when the address does not fit the list. */
  const listEdit = (list: string[], op: PatchOp["op"], j: number, v: string): boolean => {
    if (op === "append" && j === -1 && v) {
      list.push(v);
      return true;
    }
    if (op === "set" && j >= 0 && j < list.length) {
      list[j] = v;
      return true;
    }
    if (op === "remove" && j >= 0 && j < list.length) {
      removals.push({ list, index: j });
      return true;
    }
    return false;
  };

  for (const { op, target, value } of ops) {
    const v = value.trim();
    let m: RegExpMatchArray | null;
    if (op === "set" && /^(summary|headline|unique|fullName)$/.test(target)) {
      (out as Record<string, unknown>)[target] = v;
      applied++;
    } else if ((m = target.match(/^(experience|education)\[(\d+)\]\.(\w+)$/)) && op === "set") {
      const entry = (out[m[1] as "experience" | "education"] as Record<string, unknown>[])[Number(m[2])];
      if (entry && (ENTRY_FIELDS[m[1] as "experience" | "education"] as readonly string[]).includes(m[3])) {
        entry[m[3]] = v;
        applied++;
      } else ignored.push(target);
    } else if ((m = target.match(/^experience\[(\d+)\]\.bullets(?:\[(\d+)\])?$/))) {
      const e = out.experience[Number(m[1])];
      const j = m[2] === undefined ? -1 : Number(m[2]);
      if (e && listEdit(e.bullets, op, j, v)) applied++;
      else ignored.push(target);
    } else if ((m = target.match(/^(skills|languages|certifications)(?:\[(\d+)\])?$/))) {
      const list = out[m[1] as "skills" | "languages" | "certifications"];
      const j = m[2] === undefined ? -1 : Number(m[2]);
      if (listEdit(list, op, j, v)) applied++;
      else ignored.push(target);
    } else ignored.push(target);
  }
  // Removals last, from the end, so earlier addresses stay valid.
  removals.sort((a, b) => b.index - a.index).forEach(({ list, index }) => list.splice(index, 1));
  return { resume: out, applied, ignored };
}
