import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";
import { TeamColorInput } from "@/lib/api-schemas/pitwall";
import { leagueError } from "@/lib/league-errors";

export const Route = createFileRoute("/api/public/leagues/join")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "joinLeague",
        input: z.object({
          code: z.string().trim().min(4).max(12),
          teamName: z.string().trim().min(2).max(30),
          teamColor: TeamColorInput,
        }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase.rpc("join_league", {
            p_code: input.code,
            p_team_name: input.teamName,
            p_team_color: input.teamColor,
          });
          if (error) throw leagueError(error);
          return { id: data };
        },
      }),
    ),
  },
});
