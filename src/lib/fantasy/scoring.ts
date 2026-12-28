// The fantasy rules: points a driver earns in one session, by kind of session and finishing place.
export type SessionKind = "practice" | "qualifying" | "sprint" | "race";

export const BUDGET = 100;
export const ROSTER_SIZE = 4;
export const CAPTAIN_MULTIPLIER = 2;

export const POINTS_TABLE: Record<SessionKind, readonly number[]> = {
  practice: [5, 4, 3, 2, 1],
  qualifying: [10, 8, 6, 5, 4, 3, 2, 1],
  sprint: [12, 9, 7, 6, 5, 4, 3, 2, 1],
  race: [25, 20, 16, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
};

// A retirement costs points only where the result counts for the championship.
export const NOT_CLASSIFIED_PENALTY: Record<SessionKind, number> = {
  practice: 0,
  qualifying: 0,
  sprint: -2,
  race: -5,
};

export function fantasyPoints(kind: SessionKind, position: number | null, classified: boolean): number {
  if (!classified) return NOT_CLASSIFIED_PENALTY[kind];
  if (position === null || position < 1) return 0;
  return POINTS_TABLE[kind][position - 1] ?? 0;
}

export function withCaptain(points: number, isCaptain: boolean): number {
  return isCaptain ? points * CAPTAIN_MULTIPLIER : points;
}
