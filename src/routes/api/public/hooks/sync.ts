import { createFileRoute } from "@tanstack/react-router";

import { runSync } from "@/lib/sync/run.server";

// Called on a schedule by the database. It only refreshes public motorsport data (news, calendars, results)
// and recomputes scores from it, so a repeated or replayed call changes nothing.
export const Route = createFileRoute("/api/public/hooks/sync")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = /^Bearer\s+(\S+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
        if (!token) {
          return Response.json({ error: "Unauthorized" }, { status: 401 });
        }
        const requested = Number(new URL(request.url).searchParams.get("max") ?? "4");
        const max = Number.isFinite(requested) ? Math.min(Math.max(Math.trunc(requested), 1), 12) : 4;
        try {
          const report = await runSync(max);
          return Response.json(report);
        } catch (cause) {
          console.error("sync failed", cause);
          return Response.json({ error: "Sync failed" }, { status: 500 });
        }
      },
    },
  },
});
