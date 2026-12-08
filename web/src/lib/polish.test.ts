import { describe, expect, it } from "vitest";
import { capSkills, dropLabel, polishText } from "./polish";
import { sortExperience, usefulHighlights } from "./resume-layout";
import type { TailoredResume } from "./types";

describe("no machine-looking marks", () => {
  it("cleans English sentences", () => {
    expect(polishText("Serve as HR partner for ~150 managers; lead onboarding — end to end", "en")).toBe(
      "Serve as HR partner for about 150 managers, lead onboarding, end to end",
    );
    expect(polishText("Grew retention 10% → 25%", "en")).toBe("Grew retention 10% to 25%");
  });
  it("cleans Hebrew sentences and the comma before ו", () => {
    expect(polishText("ליווי ~40 מועמדים בחודש; ותיאום ראיונות", "he")).toBe("ליווי כ-40 מועמדים בחודש ותיאום ראיונות");
    expect(polishText("גיוס, וקליטה של עובדים", "he")).toBe("גיוס וקליטה של עובדים");
  });
  it("writes date ranges with a plain hyphen", () => {
    expect(polishText("2021 – 2024", "en")).toBe("2021 - 2024");
    expect(polishText("Project specialization (2024–2026)", "en")).toBe("Project specialization (2024 - 2026)");
  });
  it("replaces Hebrew typographic marks and middle dots", () => {
    expect(polishText("בר־אילן, צה״ל · רמת גן", "he")).toBe('בר-אילן, צה"ל, רמת גן');
  });
  it("drops a label at the start of a bullet", () => {
    expect(dropLabel("Onboarding: built the onboarding process for 250+ hires")).toBe("Built the onboarding process for 250+ hires");
    expect(dropLabel("קליטה: הקמת תהליך קליטה")).toBe("הקמת תהליך קליטה");
    expect(dropLabel("Reduced time-to-hire by 20%: from 40 to 32 days")).toBe("Reduced time-to-hire by 20%: from 40 to 32 days");
  });
});

describe("skills list", () => {
  it("one list of at most 6, approved skills kept", () => {
    const r = { language: "en", fullName: "", headline: "", contact: { email: "", phone: "", location: "", links: [] }, summary: "", experience: [], education: [], languages: [], certifications: [],
      skills: ["A1", "B2", "C3", "D4", "E5", "F6", "G7"], personalSkills: ["Discretion"] } as TailoredResume;
    const out = capSkills(r, ["Discretion"]);
    expect(out.skills).toHaveLength(6);
    expect(out.skills).toContain("Discretion");
    expect(out.personalSkills).toEqual([]);
  });
});

describe("skills list clean-up", () => {
  it("drops a skill written twice in another order and splits packed items", () => {
    const r = { language: "he", fullName: "", headline: "", contact: { email: "", phone: "", location: "", links: [] }, summary: "", experience: [], education: [], languages: [], certifications: [],
      skills: ["Onboarding וקליטת עובדים", "Excel", "קליטת עובדים ו-Onboarding", "שירותיות, עמידה בלחץ"] } as TailoredResume;
    expect(capSkills(r).skills).toEqual(["Onboarding וקליטת עובדים", "Excel", "שירותיות", "עמידה בלחץ"]);
  });
});

describe("order and key figures", () => {
  it("puts the current role first, then by date", () => {
    const roles = [
      { title: "A", start: "January 2024", end: "August 2025" },
      { title: "B", start: "May 2026", end: "" },
      { title: "C", start: "2020", end: "2023" },
      { title: "D", start: "03/2025", end: "היום" },
    ];
    expect(sortExperience(roles).map((r) => r.title)).toEqual(["B", "D", "A", "C"]);
  });
  it("keeps key figures only with real numbers, at least two", () => {
    expect(usefulHighlights([{ value: "40", label: "products" }, { value: "Hundreds of thousands of $", label: "budgets" }])).toEqual([]);
    expect(usefulHighlights([{ value: "1,000+", label: "employees" }, { value: "250+", label: "hires" }])).toHaveLength(2);
  });
});

import { dropUnsourcedFigures } from "./honesty";
describe("dropUnsourcedFigures", () => {
  it("drops a key figure whose number the candidate never gave", () => {
    const r = { experience: [{ highlights: [{ value: "35", label: "products" }, { value: "3", label: "regions" }] }] } as never;
    const out = dropUnsourcedFigures(r, "about 35 products with suppliers in India, China and Europe");
    expect((out as { experience: { highlights: { value: string }[] }[] }).experience[0].highlights.map((h) => h.value)).toEqual(["35"]);
  });
});
