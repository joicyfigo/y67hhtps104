import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { LeagueSummary, SessionKindSchema, toIso } from "@/lib/api-schemas/pitwall";
import { readMyLeagues } from "@/lib/leagues.server";

const iso = z.iso.datetime({ offset: true });

const UpcomingSession = z.object({
  id: z.uuid(),
  kind: SessionKindSchema,
  name: z.string(),
  startsAt: iso,
  eventId: z.uuid(),
  eventName: z.string(),
  circuit: z.string(),
  countryName: z.string(),
  seriesId: z.string(),
});

const LatestSession = UpcomingSession.extend({
  podium: z.array(
    z.object({ position: z.number(), fullName: z.string(), shortCode: z.string(), teamColor: z.string(), points: z.number() }),
  ),
});

export const Route = createFileRoute("/api/public/paddock")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getPaddock",
        public: true,
        output: z.object({
          upcoming: z.array(UpcomingSession),
          latest: z.array(LatestSession),
          nextEvent: z
            .object({ id: z.uuid(), name: z.string(), seriesId: z.string(), circuit: z.string(), countryName: z.string(), startsAt: iso })
            .nullable(),
          leagues: z.array(LeagueSummary),
          signedIn: z.boolean(),
          siteUrl: z.string(),
        }),
        handler: async ({ supabase, userId }) => {
          const now = new Date().toISOString();
          const { data: upcoming, error } = await supabase
            .from("sessions")
            .select("id, kind, name, starts_at, series_id, events(id, name, circuit, country_name)")
            .gt("starts_at", now)
            .order("starts_at", { ascending: true })
            .limit(6);
          if (error) throw error;
          const { data: latest, error: latestError } = await supabase
            .from("sessions")
            .select(
              "id, kind, name, starts_at, series_id, events(id, name, circuit, country_name), session_results(position, classified, fantasy_points, drivers(full_name, short_code, team_color))",
            )
            .eq("has_results", true)
            .order("starts_at", { ascending: false })
            .limit(4);
          if (latestError) throw latestError;
          const { data: nextEvents, error: eventError } = await supabase
            .from("events")
            .select("id, name, series_id, circuit, country_name, starts_at")
            .gt("starts_at", now)
            .order("starts_at", { ascending: true })
            .limit(1);
          if (eventError) throw eventError;
          const nextEvent = nextEvents[0];
          const base = (s: (typeof upcoming)[number]) => ({
            id: s.id,
            kind: s.kind as "practice" | "qualifying" | "sprint" | "race",
            name: s.name,
            startsAt: toIso(s.starts_at),
            eventId: s.events?.id ?? s.id,
            eventName: s.events?.name ?? "",
            circuit: s.events?.circuit ?? "",
            countryName: s.events?.country_name ?? "",
            seriesId: s.series_id,
          });
          return {
            upcoming: upcoming.filter((s) => s.events).map(base),
            latest: latest
              .filter((s) => s.events)
              .map((s) => ({
                ...base(s),
                podium: s.session_results
                  .filter((r) => r.classified && r.position !== null && r.position <= 3 && r.drivers)
                  .sort((a, b) => (a.position ?? 9) - (b.position ?? 9))
                  .map((r) => ({
                    position: r.position ?? 0,
                    fullName: r.drivers?.full_name ?? "",
                    shortCode: r.drivers?.short_code ?? "",
                    teamColor: r.drivers?.team_color ?? "8A8A8F",
                    points: r.fantasy_points,
                  })),
              })),
            nextEvent: nextEvent
              ? {
                  id: nextEvent.id,
                  name: nextEvent.name,
                  seriesId: nextEvent.series_id,
                  circuit: nextEvent.circuit,
                  countryName: nextEvent.country_name,
                  startsAt: toIso(nextEvent.starts_at),
                }
              : null,
            leagues: userId ? await readMyLeagues(supabase, userId) : [],
            signedIn: userId !== null,
            siteUrl: "https://pitwall.my.canva.site",
          };
        },
      }),
    ),
  },
});
