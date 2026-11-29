import { describe, expect, it } from "vitest";
import { estimateColumns, overflow } from "./resume-length";
import { resumeFileName } from "./file-name";
import type { TailoredResume } from "./types";

const base: TailoredResume = {
  language: "en",
  fullName: "Stefany Tzukerman Cohen",
  headline: "",
  contact: { email: "s@example.com", phone: "050-0000000", location: "Haifa", links: [] },
  summary: "HRBP with a people-first approach and business sense.",
  experience: [{ title: "HRBP", organization: "Israel Aerospace Industries", location: "Haifa", start: "2024", end: "", bullets: ["Built the onboarding process for 250+ new hires"] }],
  education: [{ degree: "B.A. in HR Management", institution: "Bar-Ilan University", start: "2021", end: "2024", details: "" }],
  skills: ["Onboarding", "Employee relations"],
  languages: ["Hebrew - Native", "English - Fluent"],
  certifications: [],
};

describe("one page", () => {
  it("a short resume fits", () => {
    expect(overflow(base)).toEqual({ side: 0, main: 0 });
  });
  it("a long resume spills over and is caught", () => {
    const long = { ...base, experience: Array.from({ length: 6 }, () => ({ ...base.experience[0], bullets: Array(7).fill("Partnered with senior managers on performance reviews, feedback and development plans across the plant") })) };
    expect(estimateColumns(long).main).toBeGreaterThan(297);
    expect(overflow(long).main).toBeGreaterThan(0);
  });
});

describe("file name", () => {
  it("matches the name on the resume", () => {
    expect(resumeFileName(base)).toBe("Stefany_Tzukerman_Cohen_CV_EN");
    expect(resumeFileName({ fullName: "סטפני צוקרמן כהן", language: "he" })).toBe("סטפני_צוקרמן_כהן_CV_HE");
  });
});
