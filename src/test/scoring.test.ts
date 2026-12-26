import { describe, expect, it } from "vitest";

import { fantasyPoints, withCaptain } from "@/lib/fantasy/scoring";

describe("fantasy scoring", () => {
  it("scores every kind of session, not only the race", () => {
    expect(fantasyPoints("practice", 1, true)).toBe(5);
    expect(fantasyPoints("qualifying", 1, true)).toBe(10);
    expect(fantasyPoints("sprint", 1, true)).toBe(12);
    expect(fantasyPoints("race", 1, true)).toBe(25);
  });

  it("gives nothing outside the points places", () => {
    expect(fantasyPoints("practice", 6, true)).toBe(0);
    expect(fantasyPoints("race", 16, true)).toBe(0);
    expect(fantasyPoints("race", null, true)).toBe(0);
  });

  it("takes points away for a retirement in a race or sprint only", () => {
    expect(fantasyPoints("race", null, false)).toBe(-5);
    expect(fantasyPoints("sprint", 3, false)).toBe(-2);
    expect(fantasyPoints("practice", null, false)).toBe(0);
  });

  it("doubles the captain, penalties included", () => {
    expect(withCaptain(25, true)).toBe(50);
    expect(withCaptain(-5, true)).toBe(-10);
    expect(withCaptain(25, false)).toBe(25);
  });
});
