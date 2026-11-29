import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
const { dedupeSkills, withoutLanguages } = await import("./tailor-pipeline");

describe("skills clean-up", () => {
  it("keeps one entry per skill", () => {
    expect(dedupeSkills(["Phone interviews", "Phone Interviews", "Excel"])).toEqual(["Phone interviews", "Excel"]);
  });
  it("moves no language into the skills", () => {
    expect(withoutLanguages(["Recruitment", "English, advanced", "אנגלית ברמה גבוהה"], ["English – Fluent", "אנגלית – שוטפת"])).toEqual(["Recruitment"]);
  });
});
