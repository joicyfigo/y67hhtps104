import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { NewsItem, toIso } from "@/lib/api-schemas/pitwall";

export const Route = createFileRoute("/api/public/news")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listNews",
        public: true,
        input: z.object({
          category: z.string().max(30).optional(),
          before: z.iso.datetime({ offset: true }).optional(),
        }),
        output: z.object({ items: z.array(NewsItem), categories: z.array(z.string()) }),
        handler: async ({ input, supabase }) => {
          let query = supabase
            .from("news_items")
            .select("id, title, summary, url, image_url, source, category, published_at")
            .order("published_at", { ascending: false })
            .order("id", { ascending: true })
            .limit(30);
          if (input.category) query = query.eq("category", input.category);
          if (input.before) query = query.lt("published_at", input.before);
          const { data, error } = await query;
          if (error) throw error;
          const { data: recent, error: categoryError } = await supabase
            .from("news_items")
            .select("category")
            .order("published_at", { ascending: false })
            .limit(300);
          if (categoryError) throw categoryError;
          const counts = new Map<string, number>();
          for (const row of recent) counts.set(row.category, (counts.get(row.category) ?? 0) + 1);
          const categories = [...counts.entries()]
            .filter(([name]) => name !== "altro")
            .sort((a, b) => b[1] - a[1])
            .map(([name]) => name);
          return {
            items: data.map((row) => ({
              id: row.id,
              title: row.title,
              summary: row.summary,
              url: row.url,
              imageUrl: row.image_url,
              source: row.source,
              category: row.category,
              publishedAt: toIso(row.published_at),
            })),
            categories,
          };
        },
      }),
    ),
  },
});
