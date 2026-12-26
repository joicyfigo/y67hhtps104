import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { EventSummary, toIso } from "@/lib/api-schemas/pitwall";

export const Route = createFileRoute("/api/public/events")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listEvents",
        public: true,
        input: z.object({
          scope: z.enum(["upcoming", "past"]),
          seriesId: z.string().max(20).optional(),
        }),
        output: z.object({ events: z.array(EventSummary) }),
        handler: async ({ input, supabase }) => {
          const now = new Date().toISOString();
          let query = supabase
            .from("events")
            .select(
              "id, series_id, name, circuit, country_code, country_name, season, starts_at, ends_at, sessions(id, kind, name, starts_at, has_results)",
            )
            .limit(40);
          query =
            input.scope === "upcoming"
              ? query.gte("ends_at", now).order("starts_at", { ascending: true }).order("id", { ascending: true })
              : query.lt("ends_at", now).order("starts_at", { ascending: false }).order("id", { ascending: true });
          if (input.seriesId) query = query.eq("series_id", input.seriesId);
          const { data, error } = await query;
          if (error) throw error;
          return {
            events: data.map((event) => ({
              id: event.id,
              seriesId: event.series_id,
              name: event.name,
              circuit: event.circuit,
              countryCode: event.country_code,
              countryName: event.country_name,
              season: event.season,
              startsAt: toIso(event.starts_at),
              endsAt: toIso(event.ends_at),
              sessions: [...event.sessions]
                .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))
                .map((s) => ({
                  id: s.id,
                  kind: s.kind as "practice" | "qualifying" | "sprint" | "race",
                  name: s.name,
                  startsAt: toIso(s.starts_at),
                  hasResults: s.has_results,
                })),
            })),
          };
        },
      }),
    ),
  },
});
