import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { DRIVER_COLUMNS, Driver, toDriver } from "@/lib/api-schemas/pitwall";
import { BUDGET, ROSTER_SIZE } from "@/lib/fantasy/scoring";

export const Route = createFileRoute("/api/public/drivers")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listDrivers",
        public: true,
        output: z.object({
          drivers: z.array(Driver),
          series: z.array(z.object({ id: z.string(), name: z.string(), shortName: z.string() })),
          budget: z.number(),
          rosterSize: z.number(),
        }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("drivers")
            .select(DRIVER_COLUMNS)
            .eq("active", true)
            .order("price", { ascending: false })
            .order("full_name", { ascending: true })
            .limit(300);
          if (error) throw error;
          const { data: series, error: seriesError } = await supabase
            .from("series")
            .select("id, name, short_name")
            .order("sort_order", { ascending: true });
          if (seriesError) throw seriesError;
          return {
            drivers: data.map(toDriver),
            series: series.map((s) => ({ id: s.id, name: s.name, shortName: s.short_name })),
            budget: BUDGET,
            rosterSize: ROSTER_SIZE,
          };
        },
      }),
    ),
  },
});
