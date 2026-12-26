import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiGet, apiHandlers, apiPatch } from "@/lib/api-route";

const Profile = z.object({ displayName: z.string() });

export const Route = createFileRoute("/api/public/profile")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getProfile",
        output: Profile,
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase.from("profiles").select("display_name").eq("id", userId).maybeSingle();
          if (error) throw error;
          return { displayName: data?.display_name ?? "Pilota" };
        },
      }),
      apiPatch({
        name: "updateProfile",
        input: z.object({ displayName: z.string().trim().min(2).max(40) }),
        output: Profile,
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("profiles")
            .update({ display_name: input.displayName })
            .eq("id", userId)
            .select("display_name")
            .single();
          if (error) throw error;
          return { displayName: data.display_name };
        },
      }),
      apiDelete({
        name: "deleteAccount",
        output: z.object({ ok: z.boolean() }),
        handler: async ({ userId }) => {
          // Removing the account is the one privileged step: it runs only for the verified caller's own id.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data: memberships } = await supabaseAdmin.from("league_members").select("league_id").eq("user_id", userId);
          const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
          if (error) throw error;
          for (const row of memberships ?? []) {
            const { count } = await supabaseAdmin
              .from("league_members")
              .select("id", { count: "exact", head: true })
              .eq("league_id", row.league_id);
            if ((count ?? 0) === 0) await supabaseAdmin.from("leagues").delete().eq("id", row.league_id);
          }
          return { ok: true };
        },
      }),
    ),
  },
});
