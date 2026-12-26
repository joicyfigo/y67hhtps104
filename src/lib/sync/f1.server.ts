import { getJson } from "./http.server";
import type { ProviderEvent, ProviderResult, ProviderSession } from "./types";

const BASE = "https://api.openf1.org/v1";
// OpenF1 allows three requests a second.
const PAUSE = 450;

interface F1Meeting {
  meeting_key: number;
  meeting_name: string;
  circuit_short_name: string;
  country_code: string;
  country_name: string;
  date_start: string;
  date_end?: string;
  year: number;
  is_cancelled?: boolean;
}
interface F1Session {
  session_key: number;
  session_type: string;
  session_name: string;
  date_start: string;
  date_end: string;
  meeting_key: number;
  is_cancelled?: boolean;
}
interface F1Result {
  position: number | null;
  driver_number: number;
  dnf?: boolean;
  dns?: boolean;
  dsq?: boolean;
}
interface F1Driver {
  driver_number: number;
  full_name: string | null;
  first_name: string | null;
  last_name: string | null;
  name_acronym: string | null;
  team_name: string | null;
  team_colour: string | null;
}

const SESSION_NAMES: Record<string, string> = {
  "Practice 1": "Prove Libere 1",
  "Practice 2": "Prove Libere 2",
  "Practice 3": "Prove Libere 3",
  Qualifying: "Qualifiche",
  "Sprint Qualifying": "Qualifiche Sprint",
  "Sprint Shootout": "Qualifiche Sprint",
  Sprint: "Sprint",
  Race: "Gara",
};

function mapSession(session: F1Session): ProviderSession | null {
  if (session.is_cancelled) return null;
  const name = SESSION_NAMES[session.session_name];
  if (!name) return null; // testing days and anything unknown
  const kind =
    session.session_type === "Practice"
      ? "practice"
      : session.session_type === "Qualifying"
        ? "qualifying"
        : session.session_name === "Sprint"
          ? "sprint"
          : "race";
  return {
    externalId: String(session.session_key),
    eventExternalId: String(session.meeting_key),
    kind,
    name,
    startsAt: new Date(session.date_start).toISOString(),
  };
}

export async function fetchF1Calendar(year: number): Promise<{ events: ProviderEvent[]; sessions: ProviderSession[] }> {
  const meetings = await getJson<F1Meeting[]>(`${BASE}/meetings?year=${year}`, PAUSE);
  const rawSessions = await getJson<F1Session[]>(`${BASE}/sessions?year=${year}`, PAUSE);
  const sessions = rawSessions.map(mapSession).filter((s): s is ProviderSession => s !== null);
  const withSessions = new Set(sessions.map((s) => s.eventExternalId));
  const events: ProviderEvent[] = [];
  for (const meeting of meetings) {
    const id = String(meeting.meeting_key);
    if (meeting.is_cancelled || !withSessions.has(id)) continue;
    const times = sessions.filter((s) => s.eventExternalId === id).map((s) => Date.parse(s.startsAt));
    const last = Math.max(...times);
    events.push({
      externalId: id,
      name: meeting.meeting_name,
      circuit: meeting.circuit_short_name,
      countryCode: meeting.country_code ?? "",
      countryName: meeting.country_name ?? "",
      season: meeting.year,
      startsAt: new Date(Math.min(...times)).toISOString(),
      endsAt: new Date(last + 3 * 3600_000).toISOString(),
    });
  }
  return { events, sessions };
}

function titleCase(value: string): string {
  return value
    .toLowerCase()
    .split(/(\s+|-)/)
    .map((part) => (part.length > 0 ? part.charAt(0).toUpperCase() + part.slice(1) : part))
    .join("");
}

export async function fetchF1Results(sessionKey: string): Promise<ProviderResult[]> {
  // OpenF1 answers 404 for a session it holds no classification for.
  const results = await getJson<F1Result[]>(`${BASE}/session_result?session_key=${sessionKey}`, PAUSE).catch(
    (cause: unknown) => {
      if (cause instanceof Error && cause.message.includes("answered 404")) return [] as F1Result[];
      throw cause;
    },
  );
  if (!Array.isArray(results) || results.length === 0) return [];
  const drivers = await getJson<F1Driver[]>(`${BASE}/drivers?session_key=${sessionKey}`, PAUSE);
  const byNumber = new Map(drivers.map((d) => [d.driver_number, d]));
  const out: ProviderResult[] = [];
  for (const row of results) {
    const driver = byNumber.get(row.driver_number);
    if (!driver || !driver.name_acronym) continue;
    const fullName =
      driver.first_name && driver.last_name
        ? `${driver.first_name} ${titleCase(driver.last_name)}`
        : titleCase(driver.full_name ?? driver.name_acronym);
    const classified = !(row.dnf || row.dns || row.dsq);
    out.push({
      driver: {
        externalId: driver.name_acronym,
        fullName,
        shortCode: driver.name_acronym,
        number: row.driver_number,
        teamName: driver.team_name ?? "",
        teamColor: (driver.team_colour ?? "8A8A8F").toUpperCase(),
      },
      position: typeof row.position === "number" ? row.position : null,
      classified,
    });
  }
  return out;
}
