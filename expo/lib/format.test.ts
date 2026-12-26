import { expect, test } from "bun:test";

import { countdownParts, credits, signed } from "./format";

test("countdown splits what is left into days, hours, minutes, seconds", () => {
  const now = Date.parse("2027-03-01T10:00:00Z");
  expect(countdownParts("2027-03-03T12:30:15Z", now)).toEqual({ days: 2, hours: 2, minutes: 30, seconds: 15 });
  expect(countdownParts("2027-02-01T00:00:00Z", now)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 });
});

test("credits and points read the Italian way", () => {
  expect(credits(27.5)).toBe("27,5");
  expect(credits(30)).toBe("30");
  expect(signed(12)).toBe("+12");
  expect(signed(-5)).toBe("-5");
});
