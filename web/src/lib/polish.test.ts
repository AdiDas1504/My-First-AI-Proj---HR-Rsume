import { describe, expect, it } from "vitest";
import { capSkills, dropLabel, polishText } from "./polish";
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
