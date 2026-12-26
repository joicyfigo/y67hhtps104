import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { DRIVER_COLUMNS, Driver, SessionKindSchema, Standing, toDriver, toIso } from "@/lib/api-schemas/pitwall";
import { BUDGET, ROSTER_SIZE } from "@/lib/fantasy/scoring";
import { leagueError } from "@/lib/league-errors";
import { readStandings } from "@/lib/leagues.server";

const TeamDriver = Driver.extend({ earned: z.number(), isCaptain: z.boolean() });

const Team = z.object({
  memberId: z.uuid(),
  teamName: z.string(),
  teamColor: z.string(),
  displayName: z.string(),
  isMine: z.boolean(),
  totalPoints: z.number(),
  spent: z.number(),
  drivers: z.array(TeamDriver),
  recent: z.array(
    z.object({
      sessionId: z.uuid(),
      sessionName: z.string(),
      kind: SessionKindSchema,
      eventName: z.string(),
      seriesId: z.string(),
      startsAt: z.iso.datetime({ offset: true }),
      points: z.number(),
    }),
  ),
});

export const Route = createFileRoute("/api/public/leagues/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getLeague",
        input: z.object({ id: z.uuid(), memberId: z.uuid().optional() }),
        output: z.object({
          id: z.uuid(),
          name: z.string(),
          code: z.string(),
          budget: z.number(),
          rosterSize: z.number(),
          standings: z.array(Standing),
          team: Team,
        }),
        handler: async ({ input, supabase, userId }) => {
          const { data: league, error } = await supabase
            .from("leagues")
            .select("id, name, code")
            .eq("id", input.id)
            .maybeSingle();
          if (error) throw error;
          if (!league) throw apiError(404, "Lega non trovata");
          const standings = await readStandings(supabase, league.id, userId);
          const shown = standings.find((s) => (input.memberId ? s.memberId === input.memberId : s.isMe));
          if (!shown) throw apiError(404, "Scuderia non trovata");

          const { data: member, error: memberError } = await supabase
            .from("league_members")
            .select("id, captain_driver_id, roster_entries(driver_id, drivers(" + DRIVER_COLUMNS + "))")
            .eq("id", shown.memberId)
            .single();
          if (memberError) throw memberError;

          const { data: scores, error: scoreError } = await supabase
            .from("member_scores")
            .select("driver_id, points, sessions(id, name, kind, starts_at, series_id, events(name))")
            .eq("member_id", shown.memberId)
            .order("created_at", { ascending: false })
            .limit(1000);
          if (scoreError) throw scoreError;

          const earned = new Map<string, number>();
          const bySession = new Map<string, { sessionId: string; sessionName: string; kind: string; eventName: string; seriesId: string; startsAt: string; points: number }>();
          for (const score of scores) {
            earned.set(score.driver_id, (earned.get(score.driver_id) ?? 0) + score.points);
            if (!score.sessions) continue;
            const entry = bySession.get(score.sessions.id) ?? {
              sessionId: score.sessions.id,
              sessionName: score.sessions.name,
              kind: score.sessions.kind,
              eventName: score.sessions.events?.name ?? "",
              seriesId: score.sessions.series_id,
              startsAt: toIso(score.sessions.starts_at),
              points: 0,
            };
            entry.points += score.points;
            bySession.set(entry.sessionId, entry);
          }

          const rows = member as unknown as {
            captain_driver_id: string | null;
            roster_entries: { driver_id: string; drivers: Parameters<typeof toDriver>[0] | null }[];
          };
          const drivers = rows.roster_entries
            .flatMap((entry) => (entry.drivers ? [entry.drivers] : []))
            .map((driver) => ({
              ...toDriver(driver),
              earned: earned.get(driver.id) ?? 0,
              isCaptain: rows.captain_driver_id === driver.id,
            }))
            .sort((a, b) => b.price - a.price);

          return {
            id: league.id,
            name: league.name,
            code: league.code,
            budget: BUDGET,
            rosterSize: ROSTER_SIZE,
            standings,
            team: {
              memberId: shown.memberId,
              teamName: shown.teamName,
              teamColor: shown.teamColor,
              displayName: shown.displayName,
              isMine: shown.isMe,
              totalPoints: shown.totalPoints,
              spent: drivers.reduce((sum, d) => sum + d.price, 0),
              drivers,
              recent: [...bySession.values()]
                .sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt))
                .slice(0, 10)
                .map((r) => ({ ...r, kind: r.kind as "practice" | "qualifying" | "sprint" | "race" })),
            },
          };
        },
      }),
      apiDelete({
        name: "leaveLeague",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase }) => {
          const { error } = await supabase.rpc("leave_league", { p_league_id: input.id });
          if (error) throw leagueError(error);
          return { ok: true };
        },
      }),
    ),
  },
});
