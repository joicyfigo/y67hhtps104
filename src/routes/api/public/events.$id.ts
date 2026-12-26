import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { EventSummary, SessionSummary, toIso } from "@/lib/api-schemas/pitwall";

const ResultRow = z.object({
  position: z.number().nullable(),
  classified: z.boolean(),
  points: z.number(),
  driverId: z.uuid(),
  fullName: z.string(),
  shortCode: z.string(),
  number: z.number().nullable(),
  teamName: z.string(),
  teamColor: z.string(),
});

export const Route = createFileRoute("/api/public/events/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getEvent",
        public: true,
        input: z.object({ id: z.uuid() }),
        output: EventSummary.omit({ sessions: true }).extend({
          sessions: z.array(SessionSummary.extend({ results: z.array(ResultRow) })),
        }),
        handler: async ({ input, supabase }) => {
          const { data: event, error } = await supabase
            .from("events")
            .select("id, series_id, name, circuit, country_code, country_name, season, starts_at, ends_at")
            .eq("id", input.id)
            .maybeSingle();
          if (error) throw error;
          if (!event) throw apiError(404, "Evento non trovato");
          const { data: sessions, error: sessionError } = await supabase
            .from("sessions")
            .select(
              "id, kind, name, starts_at, has_results, session_results(position, classified, fantasy_points, drivers(id, full_name, short_code, number, team_name, team_color))",
            )
            .eq("event_id", input.id)
            .order("starts_at", { ascending: true });
          if (sessionError) throw sessionError;
          return {
            id: event.id,
            seriesId: event.series_id,
            name: event.name,
            circuit: event.circuit,
            countryCode: event.country_code,
            countryName: event.country_name,
            season: event.season,
            startsAt: toIso(event.starts_at),
            endsAt: toIso(event.ends_at),
            sessions: sessions.map((s) => ({
              id: s.id,
              kind: s.kind as "practice" | "qualifying" | "sprint" | "race",
              name: s.name,
              startsAt: toIso(s.starts_at),
              hasResults: s.has_results,
              results: s.session_results
                .flatMap((r) =>
                  r.drivers
                    ? [
                        {
                          position: r.position,
                          classified: r.classified,
                          points: r.fantasy_points,
                          driverId: r.drivers.id,
                          fullName: r.drivers.full_name,
                          shortCode: r.drivers.short_code,
                          number: r.drivers.number,
                          teamName: r.drivers.team_name,
                          teamColor: r.drivers.team_color,
                        },
                      ]
                    : [],
                )
                .sort((a, b) => {
                  if (a.classified !== b.classified) return a.classified ? -1 : 1;
                  return (a.position ?? 999) - (b.position ?? 999);
                }),
            })),
          };
        },
      }),
    ),
  },
});
