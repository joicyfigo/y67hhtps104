import { getJson } from "./http.server";
import type { ProviderEvent, ProviderResult, ProviderSession } from "./types";

const BASE = "https://api.motogp.pulselive.com/motogp/v1/results";

interface Season {
  id: string;
  year: number;
}
interface MgpEvent {
  id: string;
  name: string;
  test: boolean;
  date_start: string;
  date_end: string;
  country?: { iso?: string; name?: string };
  circuit?: { name?: string };
  season?: { year?: number };
}
interface MgpCategory {
  id: string;
  name: string;
}
interface MgpSession {
  id: string;
  type: string;
  number: number | null;
  date: string;
}
interface MgpClassificationRow {
  position: number | null;
  status?: string;
  rider?: { full_name?: string; legacy_id?: number; number?: number };
  team?: { name?: string };
  constructor?: { name?: string };
}

const CONSTRUCTOR_COLORS: Record<string, string> = {
  Ducati: "E10600",
  Aprilia: "A15CFF",
  KTM: "FF6A00",
  Yamaha: "2D6BFF",
  Honda: "E8E8E8",
  Kalex: "19B6A4",
  Boscoscuro: "F2C200",
  Forward: "5B6CFF",
  CFMOTO: "00B3C7",
  Husqvarna: "F4F1E8",
  GASGAS: "D4002A",
};

/** The classes that race at a Grand Prix, by the series id they are stored under. */
export const MOTOGP_CLASSES: Record<string, string> = { motogp: "motogp", moto2: "moto2", moto3: "moto3" };

function titleCase(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\b[a-zà-ÿ]/g, (letter) => letter.toUpperCase())
    .replace(/\b(Of|The|De|Di)\b/g, (word) => word.toLowerCase());
}

export async function fetchMotoGpEvents(years: number[]): Promise<ProviderEvent[]> {
  const seasons = await getJson<Season[]>(`${BASE}/seasons`);
  const events: ProviderEvent[] = [];
  for (const season of seasons.filter((s) => years.includes(s.year))) {
    const rows = await getJson<MgpEvent[]>(`${BASE}/events?seasonUuid=${season.id}`);
    for (const row of rows) {
      if (row.test) continue;
      events.push({
        externalId: row.id,
        name: titleCase(row.name),
        circuit: row.circuit?.name ?? "",
        countryCode: row.country?.iso ?? "",
        countryName: row.country?.name ?? "",
        season: season.year,
        startsAt: new Date(`${row.date_start}T06:00:00Z`).toISOString(),
        endsAt: new Date(`${row.date_end}T20:00:00Z`).toISOString(),
      });
    }
  }
  return events;
}

function mapSession(eventId: string, session: MgpSession): ProviderSession | null {
  const base = { externalId: session.id, eventExternalId: eventId, startsAt: new Date(session.date).toISOString() };
  switch (session.type) {
    case "FP":
      return { ...base, kind: "practice", name: `Prove Libere ${session.number ?? ""}`.trim() };
    case "PR":
      return { ...base, kind: "practice", name: "Pre-qualifiche" };
    case "Q":
      // Q2 sets the front of the grid; Q1 only decides who reaches it.
      return session.number === 2 ? { ...base, kind: "qualifying", name: "Qualifiche" } : null;
    case "SPR":
      return { ...base, kind: "sprint", name: "Sprint" };
    case "RAC":
      return { ...base, kind: "race", name: "Gara" };
    default:
      return null;
  }
}

export async function fetchMotoGpSessions(eventId: string, className = "motogp"): Promise<ProviderSession[]> {
  const categories = await getJson<MgpCategory[]>(`${BASE}/categories?eventUuid=${eventId}`);
  const top = categories.find((c) => c.name.toLowerCase().startsWith(className));
  if (!top) return [];
  const sessions = await getJson<MgpSession[]>(`${BASE}/sessions?eventUuid=${eventId}&categoryUuid=${top.id}`);
  return sessions.map((s) => mapSession(eventId, s)).filter((s): s is ProviderSession => s !== null);
}

export async function fetchMotoGpResults(sessionId: string): Promise<ProviderResult[]> {
  const data = await getJson<{ classification?: MgpClassificationRow[] }>(
    `${BASE}/session/${sessionId}/classification?test=false`,
  );
  const out: ProviderResult[] = [];
  for (const row of data.classification ?? []) {
    const rider = row.rider;
    if (!rider?.full_name || rider.legacy_id === undefined) continue;
    const parts = rider.full_name.trim().split(/\s+/);
    const surname = parts[parts.length - 1] ?? rider.full_name;
    const constructorName = row.constructor && typeof row.constructor === "object" ? (row.constructor.name ?? "") : "";
    out.push({
      driver: {
        externalId: String(rider.legacy_id),
        fullName: rider.full_name.trim(),
        shortCode: surname.slice(0, 3).toUpperCase(),
        number: typeof rider.number === "number" ? rider.number : null,
        teamName: row.team?.name ?? constructorName,
        teamColor: CONSTRUCTOR_COLORS[constructorName] ?? "8A8A8F",
      },
      position: typeof row.position === "number" ? row.position : null,
      classified: row.status === undefined || row.status === "INSTND",
    });
  }
  return out;
}
