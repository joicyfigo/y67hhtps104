import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { LeagueSummary, TeamColorInput } from "@/lib/api-schemas/pitwall";
import { leagueError } from "@/lib/league-errors";
import { readMyLeagues } from "@/lib/leagues.server";

export const Route = createFileRoute("/api/public/leagues")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMyLeagues",
        output: z.object({ leagues: z.array(LeagueSummary) }),
        handler: async ({ supabase, userId }) => ({ leagues: await readMyLeagues(supabase, userId) }),
      }),
      apiPost({
        name: "createLeague",
        input: z.object({
          name: z.string().trim().min(2).max(40),
          teamName: z.string().trim().min(2).max(30),
          teamColor: TeamColorInput,
        }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase.rpc("create_league", {
            p_name: input.name,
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
