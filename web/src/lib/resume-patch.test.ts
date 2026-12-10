import { describe, expect, it } from "vitest";
import { applyPatch, flattenResume } from "./resume-patch";
import type { TailoredResume } from "./types";

const r: TailoredResume = {
  language: "en", fullName: "Dana", headline: "", contact: { email: "", phone: "", location: "", links: [] }, summary: "Old summary",
  experience: [{ title: "PM", organization: "Acme", location: "", start: "2024", end: "", bullets: ["A", "B", "C"] }],
  education: [{ degree: "B.A.", institution: "TAU", start: "2019", end: "2022", details: "" }],
  skills: ["Excel", "SQL"], languages: ["Hebrew - Native"], certifications: [],
};

describe("patch", () => {
  it("lists every line with its address", () => {
    const flat = flattenResume(r);
    expect(flat).toContain("experience[0].bullets[1]: B");
    expect(flat).toContain("skills[1]: SQL");
  });
  it("applies set, append and remove; ignores unknown addresses", () => {
    const { resume, applied, ignored } = applyPatch(r, [
      { op: "set", target: "summary", value: "New summary" },
      { op: "remove", target: "experience[0].bullets[0]", value: "" },
      { op: "remove", target: "experience[0].bullets[2]", value: "" },
      { op: "append", target: "experience[0].bullets", value: "D" },
      { op: "set", target: "education[0].honors", value: "With honors" },
      { op: "set", target: "experience[9].title", value: "x" },
      { op: "set", target: "contact.email", value: "x" },
    ]);
    expect(resume.summary).toBe("New summary");
    expect(resume.experience[0].bullets).toEqual(["B", "D"]);
    expect(resume.education[0].honors).toBe("With honors");
    expect(applied).toBe(5);
    expect(ignored).toEqual(["experience[9].title", "contact.email"]);
    expect(r.summary).toBe("Old summary");
  });
});
