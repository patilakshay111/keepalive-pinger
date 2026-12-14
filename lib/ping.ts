export type PingOutcome = {
  ok: boolean;
  statusCode: number | null;
  latencyMs: number | null;
};

const PING_TIMEOUT_MS = 15_000;

/** HEAD first (cheap), fall back to GET with Range so Render wakes but we download ~nothing. */
export async function pingUrl(url: string): Promise<PingOutcome> {
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PING_TIMEOUT_MS);

  try {
    let res: Response | null = null;
    try {
      res = await fetch(url, {
        method: "HEAD",
        signal: controller.signal,
        redirect: "follow",
        headers: { "User-Agent": "KeepAlive-Pinger/1.0 (+cron)" },
        next: { revalidate: 0 },
      });
    } catch {
      res = null;
    }

    // Some hosts reject HEAD — retry as a light GET.
    if (!res || res.status === 405 || res.status === 501) {
      res = await fetch(url, {
        method: "GET",
        signal: controller.signal,
        redirect: "follow",
        headers: {
          "User-Agent": "KeepAlive-Pinger/1.0 (+cron)",
          Range: "bytes=0-0",
        },
      });
      // Drain at most a chunk so sockets don't hang.
      try {
        await res.arrayBuffer();
      } catch {
        /* body best-effort */
      }
    }

    const latencyMs = Date.now() - started;
    return {
      ok: res.status >= 200 && res.status < 400,
      statusCode: res.status,
      latencyMs,
    };
  } catch {
    return { ok: false, statusCode: null, latencyMs: Date.now() - started };
  } finally {
    clearTimeout(timer);
  }
}
