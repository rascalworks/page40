export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export async function getText(fetcher: FetchLike, url: string, timeoutMs: number, accept: string): Promise<string> {
  const res = await fetcher(url, {
    headers: { accept, "user-agent": "PAGE40-teletext/1.0 (+cron)" },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

export async function getJson<T>(fetcher: FetchLike, url: string, timeoutMs: number): Promise<T> {
  return JSON.parse(await getText(fetcher, url, timeoutMs, "application/json")) as T;
}
