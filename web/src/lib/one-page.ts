import "server-only";
import { runShorten } from "./ai";
import { polishResume } from "./polish";
import { keepEverything, normalizeLanguages } from "./resume-facts";
import { estimateColumns, ONE_PAGE_MM, overflow } from "./resume-length";
import type { TailoredResume } from "./types";

/**
 * One page, always (the guidelines): when the resume is estimated to spill
 * onto a second page, the engine shortens it, up to two rounds. Shortening
 * removes words, never facts: whatever the model dropped is put back.
 * Returns the resume and whether it was shortened.
 */
export async function fitOnePage(resume: TailoredResume, keep: TailoredResume): Promise<{ resume: TailoredResume; shortened: boolean }> {
  let current = resume;
  let shortened = false;
  for (let round = 0; round < 2; round++) {
    const over = overflow(current);
    if (over.side === 0 && over.main === 0) break;
    const main = estimateColumns(current).main;
    // The share of the main column's text to cut, with a margin.
    const mainCutPercent = over.main > 0 ? Math.min(45, Math.ceil((over.main / Math.max(80, main - 60)) * 100) + 5) : 0;
    const next = await runShorten(current, { ...over, mainCutPercent }).catch((err) => {
      console.error("Shortening failed", (err as Error).message);
      return null;
    });
    if (!next) break;
    const kept = keepEverything(polishResume(next), keep).resume;
    current = { ...kept, languages: normalizeLanguages(kept.languages, kept.language), design: resume.design };
    shortened = true;
  }
  return { resume: current, shortened };
}

export { ONE_PAGE_MM };
