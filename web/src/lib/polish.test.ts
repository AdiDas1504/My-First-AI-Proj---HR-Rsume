import { describe, expect, it } from "vitest";
import { polishText } from "./polish";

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
  it("keeps date ranges and language levels", () => {
    expect(polishText("2021 – 2024", "en")).toBe("2021 – 2024");
    expect(polishText("Project specialization (2024–2026)", "en")).toBe("Project specialization (2024–2026)");
  });
});
