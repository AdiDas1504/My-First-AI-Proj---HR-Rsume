import { describe, expect, it } from "vitest";
import { newNumbers } from "./honesty";

describe("numbers in any format", () => {
  it("treats 1,000 and 1000 as the same number", () => {
    expect(newNumbers("a plant of 1,000+ employees", "מפעל של 1000 עובדים")).toEqual([]);
    expect(newNumbers("3.5 years", "3,5 שנים")).toEqual([]);
    expect(newNumbers("12,500 users", "12500")).toEqual([]);
    expect(newNumbers("1,200 employees", "1000 עובדים")).toEqual(["1200"]);
  });
});
