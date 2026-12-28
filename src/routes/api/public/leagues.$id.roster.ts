import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPut } from "@/lib/api-route";
import { ROSTER_SIZE } from "@/lib/fantasy/scoring";
import { leagueError } from "@/lib/league-errors";

export const Route = createFileRoute("/api/public/leagues/$id/roster")({
  server: {
    handlers: apiHandlers(
      apiPut({
        name: "saveRoster",
        input: z.object({
          id: z.uuid(),
          driverIds: z.array(z.uuid()).max(ROSTER_SIZE),
          captainId: z.uuid().nullable(),
          // The real team in the line-up; left out, the one already chosen stays.
          teamId: z.uuid().nullable().optional(),
        }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { data: member, error } = await supabase
            .from("league_members")
            .select("id, constructor_id")
            .eq("league_id", input.id)
            .eq("user_id", userId)
            .maybeSingle();
          if (error) throw error;
          if (!member) throw apiError(404, "Non fai parte di questa lega.");
          // The database checks the budget, the line-up size, the series and the captain, so the rule holds for every caller.
          const { error: saveError } = await supabase.rpc("save_lineup", {
            p_member_id: member.id,
            p_driver_ids: input.driverIds,
            p_captain_id: input.captainId as string,
            p_team_id: (input.teamId === undefined ? member.constructor_id : input.teamId) as string,
          });
          if (saveError) throw leagueError(saveError);
          return { ok: true };
        },
      }),
    ),
  },
});
