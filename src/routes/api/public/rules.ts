import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { SessionKindSchema } from "@/lib/api-schemas/pitwall";
import { BUDGET, CAPTAIN_MULTIPLIER, NOT_CLASSIFIED_PENALTY, POINTS_TABLE, ROSTER_SIZE } from "@/lib/fantasy/scoring";

const KINDS = ["practice", "qualifying", "sprint", "race"] as const;

export const Route = createFileRoute("/api/public/rules")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getRules",
        public: true,
        output: z.object({
          budget: z.number(),
          rosterSize: z.number(),
          captainMultiplier: z.number(),
          sessions: z.array(z.object({ kind: SessionKindSchema, points: z.array(z.number()), retirement: z.number() })),
        }),
        handler: () => ({
          budget: BUDGET,
          rosterSize: ROSTER_SIZE,
          captainMultiplier: CAPTAIN_MULTIPLIER,
          sessions: KINDS.map((kind) => ({ kind, points: [...POINTS_TABLE[kind]], retirement: NOT_CLASSIFIED_PENALTY[kind] })),
        }),
      }),
    ),
  },
});
