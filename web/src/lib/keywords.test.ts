import { describe, expect, it } from "vitest";
import { keywordMatch } from "./keywords";

describe("ATS keyword match", () => {
  const keywords = ["employee relations", "performance management", "onboarding", "Excel", "גיוס", "קליטת עובדים"];
  it("counts what appears, with endings and Hebrew prefixes", () => {
    const text = "Managed onboarding of new hires. Handled employee relations issues and performance reviews. וגיוס עובדים. Excel.";
    const m = keywordMatch(keywords, text);
    expect(m.found).toEqual(["employee relations", "onboarding", "Excel", "גיוס"]);
    expect(m.percent).toBe(67);
  });
  it("is zero for an empty list", () => {
    expect(keywordMatch([], "x").percent).toBe(0);
  });
});
