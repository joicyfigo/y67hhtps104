import { getJson } from "./http.server";
import type { ProviderEvent, ProviderResult, ProviderSession } from "./types";

// NASCAR publishes its Cup Series season and every weekend's timing as plain JSON files.
const BASE = "https://cf.nascar.com/cacher";

interface ScheduleItem {
  event_name: string;
  start_time_utc: string;
  run_type: number;
}
interface NascarRace {
  race_id: number;
  race_name: string;
  race_type_id: number;
  track_name: string;
  date_scheduled: string;
  schedule?: ScheduleItem[];
}
interface RaceResult {
  finishing_position: number;
  car_number: string;
  driver_fullname: string;
  driver_id: number;
  team_name: string;
  car_make: string;
  finishing_status: string;
  disqualified: boolean;
}
interface RunResult {
  car_number: string;
  manufacturer: string;
  driver_id: number;
  driver_name: string;
  finishing_position: number;
  disqualified: boolean;
}
interface WeekendFeed {
  weekend_race?: { results?: RaceResult[] }[];
  weekend_runs?: { run_type: number; run_date_utc: string; results?: RunResult[] }[];
}

const MAKE_COLORS: Record<string, string> = { Chevrolet: "D4A72C", Ford: "2D6BFF", Toyota: "E10600" };

const utc = (value: string) => new Date(`${value}Z`).toISOString();

export async function fetchNascarCalendar(year: number): Promise<{ events: ProviderEvent[]; sessions: ProviderSession[] }> {
  let races: NascarRace[];
  try {
    const list = await getJson<{ series_1?: NascarRace[] }>(`${BASE}/${year}/race_list_basic.json`);
    races = list.series_1 ?? [];
  } catch {
    // Next season's file does not exist until its calendar is out.
    return { events: [], sessions: [] };
  }
  const events: ProviderEvent[] = [];
  const sessions: ProviderSession[] = [];
  for (const race of races) {
    // Only the races that count for the championship; exhibitions are left out.
    if (race.race_type_id !== 1) continue;
    const id = String(race.race_id);
    const timed = (race.schedule ?? []).filter((item) => item.run_type >= 1 && item.run_type <= 3);
    const raceItem = timed.find((item) => item.run_type === 3);
    // Without a published schedule the listed time is US Eastern.
    const raceStart = raceItem ? utc(raceItem.start_time_utc) : new Date(Date.parse(`${race.date_scheduled}Z`) + 5 * 3600_000).toISOString();
    const starts = timed.map((item) => Date.parse(utc(item.start_time_utc)));
    events.push({
      externalId: id,
      name: race.race_name,
      circuit: race.track_name,
      countryCode: "US",
      countryName: "Stati Uniti",
      season: year,
      startsAt: new Date(Math.min(Date.parse(raceStart), ...starts)).toISOString(),
      endsAt: new Date(Date.parse(raceStart) + 5 * 3600_000).toISOString(),
    });
    const practices = timed.filter((item) => item.run_type === 1);
    practices.forEach((item, index) => {
      sessions.push({
        externalId: `${id}:p${index + 1}`,
        eventExternalId: id,
        kind: "practice",
        name: practices.length > 1 ? `Prove Libere ${index + 1}` : "Prove Libere",
        startsAt: utc(item.start_time_utc),
      });
    });
    const qualifying = timed.find((item) => item.run_type === 2);
    if (qualifying) {
      sessions.push({ externalId: `${id}:q`, eventExternalId: id, kind: "qualifying", name: "Qualifiche", startsAt: utc(qualifying.start_time_utc) });
    }
    sessions.push({ externalId: `${id}:r`, eventExternalId: id, kind: "race", name: "Gara", startsAt: raceStart });
  }
  return { events, sessions };
}

function shortCode(fullName: string): string {
  const parts = fullName.trim().replace(/\s+(Jr\.?|Sr\.?|II|III)$/i, "").split(/\s+/);
  return (parts[parts.length - 1] ?? fullName).replace(/[^A-Za-zÀ-ÿ]/g, "").slice(0, 3).toUpperCase();
}

/** Results for a session id made by `fetchNascarCalendar`: "<race>:r", "<race>:q" or "<race>:p<n>". */
export async function fetchNascarResults(sessionId: string): Promise<ProviderResult[]> {
  const [raceId, part] = sessionId.split(":");
  if (!raceId || !part) return [];
  const year = new Date().getUTCFullYear();
  let feed: WeekendFeed | null = null;
  for (const season of [year, year - 1]) {
    try {
      feed = await getJson<WeekendFeed>(`${BASE}/${season}/1/${raceId}/weekend-feed.json`);
      break;
    } catch {
      feed = null;
    }
  }
  if (!feed) return [];
  const raceRows = feed.weekend_race?.[0]?.results ?? [];
  if (part === "r") {
    return raceRows
      .filter((row) => row.finishing_position > 0)
      .map((row) => ({
        driver: {
          externalId: String(row.driver_id),
          fullName: row.driver_fullname.trim(),
          shortCode: shortCode(row.driver_fullname),
          number: /^\d+$/.test(row.car_number) ? Number(row.car_number) : null,
          teamName: row.team_name || row.car_make,
          teamColor: MAKE_COLORS[row.car_make] ?? "8A8A8F",
        },
        position: row.finishing_position,
        classified: row.finishing_status === "Running" && !row.disqualified,
      }));
  }
  const runs = [...(feed.weekend_runs ?? [])].sort((a, b) => a.run_date_utc.localeCompare(b.run_date_utc));
  const practice = runs.filter((run) => run.run_type === 1);
  const qualifying = runs.filter((run) => run.run_type === 2);
  // The last qualifying run is the one that sets the grid.
  const run = part === "q" ? qualifying[qualifying.length - 1] : practice[Number(part.slice(1)) - 1];
  const teams = new Map(raceRows.map((row) => [row.driver_id, row.team_name]));
  return (run?.results ?? [])
    .filter((row) => row.finishing_position > 0)
    .map((row) => ({
      driver: {
        externalId: String(row.driver_id),
        fullName: row.driver_name.trim(),
        shortCode: shortCode(row.driver_name),
        number: /^\d+$/.test(row.car_number) ? Number(row.car_number) : null,
        teamName: teams.get(row.driver_id) || row.manufacturer,
        teamColor: MAKE_COLORS[row.manufacturer] ?? "8A8A8F",
      },
      position: row.finishing_position,
      classified: !row.disqualified,
    }));
}
