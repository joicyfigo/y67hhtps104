import type { SupabaseClient } from "@supabase/supabase-js";
import type { z } from "zod/v4";

import type { Database } from "@/integrations/supabase/types";
import type { LeagueSummary, Standing } from "@/lib/api-schemas/pitwall";

type Client = SupabaseClient<Database>;

export async function readStandings(supabase: Client, leagueId: string, userId: string): Promise<z.input<typeof Standing>[]> {
  const { data, error } = await supabase.rpc("league_standings", { p_league_id: leagueId });
  if (error) throw error;
  return data.map((row) => ({
    memberId: row.member_id,
    teamName: row.team_name,
    teamColor: row.team_color,
    displayName: row.display_name,
    totalPoints: Number(row.total_points),
    lastPoints: Number(row.last_points),
    driverCount: Number(row.driver_count),
    isMe: row.user_id === userId,
  }));
}

export async function readMyLeagues(supabase: Client, userId: string): Promise<z.input<typeof LeagueSummary>[]> {
  const { data, error } = await supabase
    .from("league_members")
    .select("team_name, team_color, created_at, leagues(id, name, code, series_id)")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  const out: z.input<typeof LeagueSummary>[] = [];
  for (const row of data) {
    if (!row.leagues) continue;
    const standings = await readStandings(supabase, row.leagues.id, userId);
    const index = standings.findIndex((s) => s.isMe);
    out.push({
      id: row.leagues.id,
      name: row.leagues.name,
      code: row.leagues.code,
      seriesId: row.leagues.series_id,
      memberCount: standings.length,
      teamName: row.team_name,
      teamColor: row.team_color,
      points: standings[index]?.totalPoints ?? 0,
      rank: index + 1,
    });
  }
  return out;
}
