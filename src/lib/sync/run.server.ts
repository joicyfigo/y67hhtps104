import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { fantasyPoints, type SessionKind } from "@/lib/fantasy/scoring";

import { fetchF1Calendar, fetchF1Results } from "./f1.server";
import { fetchMotoGpEvents, fetchMotoGpResults, fetchMotoGpSessions, MOTOGP_CLASSES } from "./motogp.server";
import { fetchNascarCalendar, fetchNascarResults } from "./nascar.server";
import { fetchNews } from "./news.server";
import type { ProviderEvent, ProviderResult, ProviderSession } from "./types";

const HOUR = 3600_000;
const CALENDAR_EVERY = 6 * HOUR;
// A result is asked for only once the session has had time to finish.
const WAIT_AFTER_START: Record<SessionKind, number> = {
  practice: 75 * 60_000,
  qualifying: 75 * 60_000,
  sprint: 75 * 60_000,
  race: 150 * 60_000,
};
const GIVE_UP_AFTER = 10 * 24 * HOUR;

export interface SyncReport {
  skipped: boolean;
  news: number;
  calendars: string[];
  scored: { session: string; results: number; teams: number }[];
  pending: number;
  errors: string[];
}

async function readState<T>(key: string): Promise<T | null> {
  const { data } = await supabaseAdmin.from("sync_state").select("value").eq("key", key).maybeSingle();
  return (data?.value as T | undefined) ?? null;
}

async function writeState(key: string, value: unknown): Promise<void> {
  await supabaseAdmin
    .from("sync_state")
    .upsert({ key, value: value as never, updated_at: new Date().toISOString() }, { onConflict: "key" });
}

async function saveCalendar(seriesId: string, events: ProviderEvent[], sessions: ProviderSession[]): Promise<void> {
  if (events.length > 0) {
    const { error } = await supabaseAdmin.from("events").upsert(
      events.map((e) => ({
        series_id: seriesId,
        external_id: e.externalId,
        name: e.name,
        circuit: e.circuit,
        country_code: e.countryCode,
        country_name: e.countryName,
        season: e.season,
        starts_at: e.startsAt,
        ends_at: e.endsAt,
      })),
      { onConflict: "series_id,external_id" },
    );
    if (error) throw error;
  }
  if (sessions.length === 0) return;
  const externalIds = [...new Set(sessions.map((s) => s.eventExternalId))];
  const { data: eventRows, error: eventError } = await supabaseAdmin
    .from("events")
    .select("id, external_id")
    .eq("series_id", seriesId)
    .in("external_id", externalIds);
  if (eventError) throw eventError;
  const eventIds = new Map((eventRows ?? []).map((row) => [row.external_id, row.id]));
  const rows = sessions.flatMap((s) => {
    const eventId = eventIds.get(s.eventExternalId);
    return eventId
      ? [{ event_id: eventId, series_id: seriesId, external_id: s.externalId, kind: s.kind, name: s.name, starts_at: s.startsAt }]
      : [];
  });
  // scored_at and has_results are left out, so a schedule refresh never un-scores a session.
  const { error } = await supabaseAdmin.from("sessions").upsert(rows, { onConflict: "series_id,external_id" });
  if (error) throw error;
}

async function syncF1Calendar(now: Date): Promise<void> {
  for (const year of [now.getUTCFullYear(), now.getUTCFullYear() + 1]) {
    const { events, sessions } = await fetchF1Calendar(year);
    await saveCalendar("f1", events, sessions);
  }
}

async function syncNascarCalendar(now: Date): Promise<void> {
  for (const year of [now.getUTCFullYear(), now.getUTCFullYear() + 1]) {
    const { events, sessions } = await fetchNascarCalendar(year);
    await saveCalendar("nascar", events, sessions);
  }
}

/** One Grand Prix calendar serves MotoGP, Moto2 and Moto3: the same events, each class with its own sessions. */
async function syncMotoGpEvents(now: Date): Promise<void> {
  const events = await fetchMotoGpEvents([now.getUTCFullYear(), now.getUTCFullYear() + 1]);
  for (const seriesId of Object.keys(MOTOGP_CLASSES)) await saveCalendar(seriesId, events, []);
}

async function syncMotoGpSessions(now: Date, seriesId: string, maxEvents: number): Promise<void> {
  // Session times are published event by event: ask for the ones we lack, a few per run.
  const stateKey = `${seriesId}_session_checks`;
  const checks = (await readState<Record<string, string>>(stateKey)) ?? {};
  const { data: events, error } = await supabaseAdmin
    .from("events")
    .select("id, external_id, starts_at, ends_at, sessions(id)")
    .eq("series_id", seriesId)
    .order("starts_at", { ascending: true });
  if (error) throw error;
  let fetched = 0;
  for (const event of events ?? []) {
    if (fetched >= maxEvents) break;
    const startsIn = Date.parse(event.starts_at) - now.getTime();
    const over = Date.parse(event.ends_at) < now.getTime();
    const has = event.sessions.length > 0;
    const last = checks[event.external_id] ? Date.parse(checks[event.external_id] ?? "") : 0;
    const age = now.getTime() - last;
    const due = !has
      ? age > (over || startsIn < 14 * 24 * HOUR ? 6 * HOUR : 48 * HOUR)
      : !over && startsIn < 7 * 24 * HOUR && age > 12 * HOUR;
    if (!due) continue;
    const sessions = await fetchMotoGpSessions(event.external_id, MOTOGP_CLASSES[seriesId] ?? seriesId);
    await saveCalendar(seriesId, [], sessions);
    checks[event.external_id] = now.toISOString();
    fetched++;
  }
  if (fetched > 0) await writeState(stateKey, checks);
}

function fetchResults(seriesId: string, externalId: string): Promise<ProviderResult[]> {
  if (seriesId === "f1") return fetchF1Results(externalId);
  if (seriesId === "nascar") return fetchNascarResults(externalId);
  return fetchMotoGpResults(externalId);
}

async function saveResults(
  session: { id: string; series_id: string; kind: string; starts_at: string },
  results: ProviderResult[],
): Promise<number> {
  const unique = [...new Map(results.map((r) => [r.driver.externalId, r])).values()];
  const { error: driverError } = await supabaseAdmin.from("drivers").upsert(
    unique.map((r) => ({
      series_id: session.series_id,
      external_id: r.driver.externalId,
      full_name: r.driver.fullName,
      short_code: r.driver.shortCode,
      number: r.driver.number,
      team_name: r.driver.teamName,
      team_color: r.driver.teamColor,
      updated_at: new Date().toISOString(),
    })),
    { onConflict: "series_id,external_id" },
  );
  if (driverError) throw driverError;
  const { data: drivers, error: readError } = await supabaseAdmin
    .from("drivers")
    .select("id, external_id")
    .eq("series_id", session.series_id)
    .in(
      "external_id",
      unique.map((r) => r.driver.externalId),
    );
  if (readError) throw readError;
  const ids = new Map((drivers ?? []).map((d) => [d.external_id, d.id]));
  const kind = session.kind as SessionKind;
  const rows = unique.flatMap((r) => {
    const driverId = ids.get(r.driver.externalId);
    return driverId
      ? [
          {
            session_id: session.id,
            driver_id: driverId,
            position: r.position,
            classified: r.classified,
            fantasy_points: fantasyPoints(kind, r.position, r.classified),
          },
        ]
      : [];
  });
  const { error } = await supabaseAdmin.from("session_results").upsert(rows, { onConflict: "session_id,driver_id" });
  if (error) throw error;
  const { data: teams, error: scoreError } = await supabaseAdmin.rpc("score_session", { p_session_id: session.id });
  if (scoreError) throw scoreError;

  if (kind === "race") {
    // Whoever started the newest race is on the market; the others are not.
    const { data: newer } = await supabaseAdmin
      .from("sessions")
      .select("id")
      .eq("series_id", session.series_id)
      .eq("kind", "race")
      .eq("has_results", true)
      .gt("starts_at", session.starts_at)
      .limit(1);
    if ((newer ?? []).length === 0) {
      const starters = [...ids.values()];
      await supabaseAdmin.from("drivers").update({ active: false }).eq("series_id", session.series_id);
      await supabaseAdmin.from("drivers").update({ active: true }).in("id", starters);
    }
  }
  return teams ?? 0;
}

async function scorePending(now: Date, max: number, report: SyncReport): Promise<void> {
  const { data: pending, error } = await supabaseAdmin
    .from("sessions")
    .select("id, series_id, external_id, kind, name, starts_at")
    .is("scored_at", null)
    .lt("starts_at", new Date(now.getTime() - 75 * 60_000).toISOString())
    .order("starts_at", { ascending: true })
    .limit(max + 20);
  if (error) throw error;
  const touched = new Set<string>();
  let done = 0;
  for (const session of pending ?? []) {
    if (done >= max) break;
    const age = now.getTime() - Date.parse(session.starts_at);
    if (age < WAIT_AFTER_START[session.kind as SessionKind]) continue;
    try {
      const results = await fetchResults(session.series_id, session.external_id);
      if (results.length === 0) {
        if (age > GIVE_UP_AFTER) {
          await supabaseAdmin.from("sessions").update({ scored_at: now.toISOString() }).eq("id", session.id);
        }
        done++;
        continue;
      }
      const teams = await saveResults(session, results);
      touched.add(session.series_id);
      report.scored.push({ session: `${session.series_id} ${session.name} ${session.starts_at.slice(0, 10)}`, results: results.length, teams });
      done++;
    } catch (cause) {
      report.errors.push(`${session.series_id} ${session.external_id}: ${cause instanceof Error ? cause.message : String(cause)}`);
      done++;
    }
  }
  for (const seriesId of touched) {
    const { error: priceError } = await supabaseAdmin.rpc("recompute_prices", { p_series_id: seriesId });
    if (priceError) report.errors.push(`prices ${seriesId}: ${priceError.message}`);
  }
  const { count } = await supabaseAdmin
    .from("sessions")
    .select("id", { count: "exact", head: true })
    .is("scored_at", null)
    .lt("starts_at", now.toISOString());
  report.pending = count ?? 0;
}

async function syncNews(report: SyncReport): Promise<void> {
  const rows = await fetchNews();
  if (rows.length === 0) return;
  const unique = [...new Map(rows.map((row) => [row.guid, row])).values()];
  const { error } = await supabaseAdmin.from("news_items").upsert(unique, { onConflict: "guid" });
  if (error) throw error;
  report.news = unique.length;
  await supabaseAdmin
    .from("news_items")
    .delete()
    .lt("published_at", new Date(Date.now() - 45 * 24 * HOUR).toISOString());
}

export async function runSync(maxSessions: number): Promise<SyncReport> {
  const now = new Date();
  const report: SyncReport = { skipped: false, news: 0, calendars: [], scored: [], pending: 0, errors: [] };

  // The route is callable by anyone, so runs closer than 20 seconds apart do nothing.
  const lastRun = await readState<{ at: string }>("last_run");
  if (lastRun && now.getTime() - Date.parse(lastRun.at) < 20_000) return { ...report, skipped: true };
  await writeState("last_run", { at: now.toISOString() });

  const step = async (name: string, work: () => Promise<void>) => {
    try {
      await work();
    } catch (cause) {
      report.errors.push(`${name}: ${cause instanceof Error ? cause.message : String(cause)}`);
    }
  };

  await step("news", () => syncNews(report));

  const calendars = (await readState<Record<string, string>>("calendars")) ?? {};
  const due = (key: string) => now.getTime() - Date.parse(calendars[key] ?? "1970-01-01") > CALENDAR_EVERY;
  if (due("f1")) {
    await step("f1 calendar", async () => {
      await syncF1Calendar(now);
      calendars["f1"] = now.toISOString();
      report.calendars.push("f1");
    });
  }
  if (due("nascar")) {
    await step("nascar calendar", async () => {
      await syncNascarCalendar(now);
      calendars["nascar"] = now.toISOString();
      report.calendars.push("nascar");
    });
  }
  if (due("grandprix")) {
    await step("motogp calendar", async () => {
      await syncMotoGpEvents(now);
      calendars["grandprix"] = now.toISOString();
      report.calendars.push("motogp");
    });
  }
  for (const seriesId of Object.keys(MOTOGP_CLASSES)) {
    await step(`${seriesId} sessions`, () => syncMotoGpSessions(now, seriesId, seriesId === "motogp" ? 5 : 3));
  }
  await writeState("calendars", calendars);

  await step("results", () => scorePending(now, maxSessions, report));
  return report;
}
