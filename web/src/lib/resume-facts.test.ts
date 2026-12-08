import { describe, expect, it } from "vitest";
import { applyCorrections, keepEverything, normalizeLanguages, parseLanguage, schoolEntriesWithDegree, verifiableFields } from "./resume-facts";
import type { TailoredResume } from "./types";

const base = (): TailoredResume => ({
  language: "he",
  fullName: "דנה כהן",
  headline: "",
  contact: { email: "dana@example.com", phone: "050-1234567", location: "תל אביב", links: [] },
  summary: "",
  experience: [
    { title: "סטודנטית במשאבי אנוש", organization: "אלביט", location: "", start: "2022", end: "", bullets: ["קליטת עובדים", "ארגון האפי האוור"], scope: "משרת סטודנט" },
    { title: "מלצרית", organization: "קפה ג'ו", location: "", start: "2019", end: "2021", bullets: ["שירות לקוחות"] },
  ],
  education: [{ degree: "תואר ראשון בפסיכולוגיה", institution: "אוניברסיטת תל אביב", start: "2020", end: "", details: "", status: "בלימודים" }],
  skills: ["Excel", "עבודת צוות"],
  languages: ["עברית - שפת אם", "English - Very High Level"],
  certifications: ["קורס מגייסים"],
});

describe("languages", () => {
  it("maps any wording onto the four levels", () => {
    expect(parseLanguage("English - Very High Level")).toEqual({ name: "English", level: "fluent" });
    expect(parseLanguage("ערבית (בסיסית)")).toEqual({ name: "ערבית", level: "basic" });
    expect(parseLanguage("רוסית: שפת אם")).toEqual({ name: "רוסית", level: "native" });
    expect(parseLanguage("French - good")).toEqual({ name: "French", level: "professional" });
    expect(normalizeLanguages(["English - Very High Level", "עברית - רמה גבוהה"], "he")).toEqual(["English - שוטפת", "עברית - שוטפת"]);
    expect(normalizeLanguages(["Hebrew - mother tongue", "English - intermediate"], "en")).toEqual(["Hebrew - Native", "English - Basic"]);
  });
  it("leaves a language without a level alone", () => {
    expect(normalizeLanguages(["ספרדית"], "he")).toEqual(["ספרדית"]);
  });
});

describe("corrections", () => {
  it("lists every detail with stable ids", () => {
    const ids = verifiableFields(base()).map((f) => f.id);
    expect(ids).toContain("exp-0-title");
    expect(ids).toContain("exp-0-scope");
    expect(ids).toContain("edu-0-status");
    expect(ids).toContain("skill-1");
    expect(ids).toContain("lang-1");
  });
  it("applies a correction and removes what was cleared", () => {
    const { profile, removed } = applyCorrections(base(), {
      "exp-0-title": "רכזת משאבי אנוש",
      "exp-0-scope": "משרה מלאה",
      "edu-0-status": "הושלם",
      "edu-0-dates": "2020 - 2024",
      "lang-1": "",
      "exp-1-title": "",
      "exp-1-org": "",
      "not-a-field": "x",
    });
    expect(profile.experience[0].title).toBe("רכזת משאבי אנוש");
    expect(profile.experience[0].scope).toBe("משרה מלאה");
    expect(profile.education[0]).toMatchObject({ status: "הושלם", start: "2020", end: "2024" });
    expect(profile.languages).toEqual(["עברית - שפת אם"]);
    expect(profile.experience).toHaveLength(1);
    expect(removed).toContain("English - Very High Level");
  });
});

describe("keepEverything", () => {
  it("puts back languages, roles and studies the writer dropped, not extra skills", () => {
    const original = base();
    const written: TailoredResume = {
      ...original,
      experience: [original.experience[0]],
      education: [],
      skills: ["Excel", "גיוס"],
      languages: ["עברית - שפת אם"],
      certifications: [],
    };
    const { resume, restored } = keepEverything(written, original);
    // The resume shows the 4-6 skills that match the job; other skills are not put back.
    expect(resume.skills).toEqual(["Excel", "גיוס"]);
    expect(resume.languages).toEqual(["עברית - שפת אם", "English - שוטפת"]);
    expect(resume.experience.map((e) => e.organization)).toEqual(["אלביט", "קפה ג'ו"]);
    expect(resume.experience[1].bullets).toHaveLength(1);
    expect(resume.education).toHaveLength(1);
    expect(resume.certifications).toEqual(["קורס מגייסים"]);
    expect(restored.length).toBeGreaterThan(3);
  });
  it("keeps approved skills and drops what the candidate removed", () => {
    const original = base();
    const { resume } = keepEverything({ ...original }, original, { extraSkills: ["ראיונות עבודה"], removed: ["קורס מגייסים"] });
    expect(resume.skills).toContain("ראיונות עבודה");
    expect(resume.certifications).toEqual([]);
  });
});

describe("keepEverything in a revision round", () => {
  it("respects a removal the candidate asked for", () => {
    const original = base();
    const written = { ...original, experience: [original.experience[0]], skills: ["Excel"] };
    const { resume } = keepEverything(written, original, { removed: ["מלצרית | קפה ג'ו", "עבודת צוות"] });
    expect(resume.experience).toHaveLength(1);
    expect(resume.skills).toEqual(["Excel"]);
  });
});

describe("education clean-up", () => {
  it("finds high school next to a degree", () => {
    const p = base();
    p.education.push({ degree: "תעודת בגרות מלאה", institution: "תיכון הכפר הירוק", start: "2013", end: "2016", details: "" });
    expect(schoolEntriesWithDegree(p)).toEqual([1]);
    expect(schoolEntriesWithDegree({ ...p, education: [p.education[1]] })).toEqual([]);
  });
  it("a program merged into its degree counts as kept", () => {
    const p = base();
    p.education.push({ degree: "תוכנית מנטורינג", institution: "עמותת משאבי אנוש", start: "2021", end: "2024", details: "" });
    const written = { ...p, education: [{ ...p.education[0], details: "כולל השתתפות בתוכנית מנטורינג" }] };
    expect(keepEverything(written, p).resume.education).toHaveLength(1);
  });
});
