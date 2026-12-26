import { getText } from "./http.server";

export interface NewsRow {
  guid: string;
  title: string;
  summary: string;
  url: string;
  image_url: string | null;
  source: string;
  category: string;
  published_at: string;
}

const FEEDS = [{ url: "https://it.motorsport.com/rss/all/news/", source: "Motorsport.com" }];

const CATEGORY_BY_PATH: Record<string, string> = {
  f1: "f1",
  motogp: "motogp",
  "formula-e": "formula-e",
  wec: "wec",
  "le-mans": "wec",
  wrc: "rally",
  dakar: "rally",
  indycar: "indycar",
  "nascar-cup": "nascar",
  nascar: "nascar",
  wsbk: "superbike",
  f2: "formule",
  f3: "formule",
  moto2: "moto",
  moto3: "moto",
};

function decode(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<a\b[^>]*class=['"]more['"][\s\S]*?<\/a>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/\s+/g, " ")
    .trim();
}

function tag(item: string, name: string): string {
  const match = new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, "i").exec(item);
  return match?.[1] ?? "";
}

export function parseFeed(xml: string, source: string): NewsRow[] {
  const rows: NewsRow[] = [];
  for (const match of xml.matchAll(/<item\b[\s\S]*?<\/item>/gi)) {
    const item = match[0];
    const title = decode(tag(item, "title"));
    const rawLink = decode(tag(item, "link"));
    const published = Date.parse(decode(tag(item, "pubDate")));
    if (!title || !rawLink.startsWith("https://") || Number.isNaN(published)) continue;
    const url = rawLink.split("?")[0] ?? rawLink;
    const image =
      /<enclosure\b[^>]*url=["']([^"']+)["']/i.exec(item)?.[1] ??
      /<media:(?:content|thumbnail)\b[^>]*url=["']([^"']+)["']/i.exec(item)?.[1] ??
      null;
    const segment = /^https:\/\/[^/]+\/([^/]+)\//.exec(url)?.[1] ?? "";
    let summary = decode(tag(item, "description")).replace(/\s*\.\.\.\s*$/, "…");
    if (summary.length > 280) summary = `${summary.slice(0, 277).trimEnd()}…`;
    rows.push({
      guid: decode(tag(item, "guid")) || url,
      title,
      summary,
      url,
      image_url: image && image.startsWith("https://") ? image.replace(/&amp;/g, "&") : null,
      source,
      category: CATEGORY_BY_PATH[segment] ?? "altro",
      published_at: new Date(published).toISOString(),
    });
  }
  return rows;
}

export async function fetchNews(): Promise<NewsRow[]> {
  const all: NewsRow[] = [];
  for (const feed of FEEDS) {
    try {
      all.push(...parseFeed(await getText(feed.url), feed.source));
    } catch (error) {
      console.error("news feed failed", feed.url, error);
    }
  }
  return all;
}
