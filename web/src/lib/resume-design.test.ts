import { describe, expect, it } from "vitest";
import { contactFit, designOf, textEm } from "./resume-design";

describe("resume design", () => {
  it("falls back to the builder template and the default font", () => {
    expect(designOf({}, "modern")).toEqual({ theme: "modern", font: "heebo" });
    expect(designOf({ design: { theme: "teal", font: "frank" } })).toEqual({ theme: "teal", font: "frank" });
  });
  it("keeps long contact lines on one line by shrinking them", () => {
    const short = contactFit("050-1234567");
    const long = contactFit("very.long.first.last.name@some-company.co.il");
    expect(short.nowrap && long.nowrap).toBe(true);
    expect(long.fontSize).toContain("clamp(6.5pt");
    expect(contactFit("x".repeat(80)).nowrap).toBe(false);
    // Narrow letters take less room than wide ones.
    expect(textEm("illi.il")).toBeLessThan(textEm("mmmm@mm"));
  });
});
