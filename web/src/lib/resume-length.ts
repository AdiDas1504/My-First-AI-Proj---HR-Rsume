import { splitSkills } from "./resume-layout";
import type { TailoredResume } from "./types";

/**
 * Estimated height, in mm, of each column of the designed resume (A4 is 297mm).
 * A simple model fitted to real renders of varied Hebrew and English resumes
 * (within about ±10mm), so the server can tell, without a browser, whether a
 * resume spills onto a second page and needs shortening.
 */
const CPL_MAIN = 68.5; // characters per line, main column
const CPL_SIDE = 26; // characters per line, sidebar
const LINE = 5.2; // mm per body line
export const PAGE_MM = 297;
/** Room to spare for the model's error. */
export const ONE_PAGE_MM = 285;

const lines = (text: string | undefined, cpl: number) => (text ? Math.max(1, Math.ceil(text.length / cpl)) : 0);

export function estimateColumns(r: TailoredResume): { side: number; main: number } {
  // main column
  let main = 11;
  if (r.summary) main += 10 + lines(r.summary, CPL_MAIN) * LINE;
  if (r.experience.length) {
    main += 16.15;
    r.experience.forEach((e, k) => {
      if (k) main += 4.2;
      main += lines(e.title, CPL_MAIN * 0.85 - 14) * 5.3;
      const place = [e.organization, e.companyNote, e.location].filter(Boolean).join(" | ");
      if (place) main += lines(place, CPL_MAIN * 1.05) * 4.6;
      if (e.highlights?.length) main += 15;
      if (e.bullets.length) main += 1.6 + e.bullets.reduce((t, b) => t + lines(b, CPL_MAIN * 0.94) * LINE, 0) + 0.5 * (e.bullets.length - 1);
    });
  }
  main += 11;

  // sidebar
  const section = 15.7;
  let side = 11 + lines(r.fullName, CPL_SIDE * 0.48) * 8.2;
  const contact = [r.contact.email, r.contact.phone, r.contact.location, ...r.contact.links].filter(Boolean);
  side += 4.2 + contact.length * 4.6;
  if (r.education.length) {
    side += section;
    for (const e of r.education) {
      side += (lines(e.degree, CPL_SIDE) + lines(e.institution, CPL_SIDE)) * LINE + 4.3 + 1.6;
      if (e.details) side += lines(e.details, CPL_SIDE * 1.15) * 4.6;
      if (e.honors) side += lines(e.honors, CPL_SIDE * 1.1) * 4.8;
    }
  }
  const { skills, tools } = splitSkills(r.skills, r.language);
  for (const group of [skills, r.personalSkills ?? [], tools]) {
    if (group.length) side += section + lines(group.join(", "), CPL_SIDE * 1.05) * 5.2;
  }
  for (const list of [r.certifications, r.languages]) {
    if (list.length) side += section + list.reduce((t, x) => t + lines(x, CPL_SIDE * 0.9) * LINE, 0) + 1.05 * (list.length - 1);
  }
  if (r.unique) side += section + lines(r.unique, CPL_SIDE) * LINE;
  side += 11;
  return { side: Math.round(side), main: Math.round(main) };
}

/** How far past one page each column is (0 when it fits). */
export function overflow(r: TailoredResume): { side: number; main: number } {
  const c = estimateColumns(r);
  return { side: Math.max(0, c.side - ONE_PAGE_MM), main: Math.max(0, c.main - ONE_PAGE_MM) };
}
