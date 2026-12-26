// Results providers are public JSON APIs with tight rate limits: one polite GET, one retry after a pause.
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function getJson<T>(url: string, pauseMs = 0): Promise<T> {
  if (pauseMs > 0) await sleep(pauseMs);
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "PitWallFantasy/1.0" },
      signal: AbortSignal.timeout(15000),
    });
    if (response.status === 429 || response.status >= 500) {
      await sleep(1200 * (attempt + 1));
      continue;
    }
    if (!response.ok) throw new Error(`GET ${url} answered ${response.status}`);
    return (await response.json()) as T;
  }
  throw new Error(`GET ${url} kept failing`);
}

export async function getText(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: { Accept: "application/rss+xml, application/xml, text/xml", "User-Agent": "Mozilla/5.0 (PitWallFantasy)" },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`GET ${url} answered ${response.status}`);
  return response.text();
}
