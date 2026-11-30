import type { TailoredResume } from "./types";

/**
 * The file name matches the name at the top of the resume, e.g.
 * "Stefany_Tzukerman_Cohen_CV_EN" or "סטפני_צוקרמן_כהן_CV_HE".
 */
export function resumeFileName(r: Pick<TailoredResume, "fullName" | "language">, suffix = "CV"): string {
  const name = r.fullName
    .replace(/[\\/:*?"<>|.,]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .join("_")
    .slice(0, 60);
  return `${name || "Resume"}_${suffix}_${r.language.toUpperCase()}`;
}
