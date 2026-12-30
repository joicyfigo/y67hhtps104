import { z } from "zod/v4";

const iso = z.iso.datetime({ offset: true });

export const SessionKindSchema = z.enum(["practice", "qualifying", "sprint", "race"]);

export const Driver = z.object({
  id: z.uuid(),
  seriesId: z.string(),
  fullName: z.string(),
  shortCode: z.string(),
  number: z.number().nullable(),
  teamName: z.string(),
  teamColor: z.string(),
  price: z.number(),
  seasonPoints: z.number(),
  active: z.boolean(),
});

/** A real team (a constructor) that a fantasy line-up can field next to its drivers. */
export const RealTeam = z.object({
  id: z.uuid(),
  seriesId: z.string(),
  name: z.string(),
  color: z.string(),
  price: z.number(),
  seasonPoints: z.number(),
});

export type RealTeamRow = { id: string; series_id: string; name: string; color: string; price: number; season_points: number };

export const REAL_TEAM_COLUMNS = "id, series_id, name, color, price, season_points";

export function toRealTeam(row: RealTeamRow): z.input<typeof RealTeam> {
  return { id: row.id, seriesId: row.series_id, name: row.name, color: row.color, price: Number(row.price), seasonPoints: row.season_points };
}

export const SessionSummary = z.object({
  id: z.uuid(),
  kind: SessionKindSchema,
  name: z.string(),
  startsAt: iso,
  hasResults: z.boolean(),
});

export const EventSummary = z.object({
  id: z.uuid(),
  seriesId: z.string(),
  name: z.string(),
  circuit: z.string(),
  countryCode: z.string(),
  countryName: z.string(),
  season: z.number(),
  startsAt: iso,
  endsAt: iso,
  sessions: z.array(SessionSummary),
});

export const NewsItem = z.object({
  id: z.uuid(),
  title: z.string(),
  summary: z.string(),
  url: z.string(),
  imageUrl: z.string().nullable(),
  source: z.string(),
  category: z.string(),
  publishedAt: iso,
});

export const Standing = z.object({
  memberId: z.uuid(),
  teamName: z.string(),
  teamColor: z.string(),
  displayName: z.string(),
  totalPoints: z.number(),
  lastPoints: z.number(),
  driverCount: z.number(),
  isMe: z.boolean(),
});

export const LeagueSummary = z.object({
  id: z.uuid(),
  name: z.string(),
  code: z.string(),
  // The championship the league plays; null when it is open to all of them.
  seriesId: z.string().nullable(),
  memberCount: z.number(),
  teamName: z.string(),
  teamColor: z.string(),
  points: z.number(),
  rank: z.number(),
});

export const TeamColorInput = z.string().regex(/^[0-9A-Fa-f]{6}$/);

export type DriverRow = {
  id: string;
  series_id: string;
  full_name: string;
  short_code: string;
  number: number | null;
  team_name: string;
  team_color: string;
  price: number;
  season_points: number;
  active: boolean;
};

export const DRIVER_COLUMNS = "id, series_id, full_name, short_code, number, team_name, team_color, price, season_points, active";

export function toDriver(row: DriverRow): z.input<typeof Driver> {
  return {
    id: row.id,
    seriesId: row.series_id,
    fullName: row.full_name,
    shortCode: row.short_code,
    number: row.number,
    teamName: row.team_name,
    teamColor: row.team_color,
    price: Number(row.price),
    seasonPoints: row.season_points,
    active: row.active,
  };
}

// Postgres timestamps arrive as +00:00 offsets; normalise so every client sees one format.
export function toIso(value: string): string {
  return new Date(value).toISOString();
}
