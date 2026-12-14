import { NextResponse } from "next/server";
import { getSessionSafe } from "@/lib/auth";
import { normalizeEmail } from "@/lib/links";
import { getAllLinks, getUserLinks, saveUserLinks, updateLinkResult } from "@/lib/store";
import { pingUrl } from "@/lib/ping";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function isAuthorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  // Allow Vercel Cron (it can't set custom headers) when no secret is configured in dev.
  if (!secret) return true;
  const url = new URL(req.url);
  if (url.searchParams.get("secret") === secret) return true;
  const auth = req.headers.get("authorization");
  if (auth === `Bearer ${secret}`) return true;
  // Vercel Cron sends this header on scheduled runs.
  if (req.headers.get("x-vercel-cron") === "1") return true;
  return false;
}

/**
 * GET /api/ping — hit by Vercel Cron every 5 minutes (vercel.json).
 * Pings EVERY link of EVERY user with concurrency cap, HEAD-first (~1KB).
 */
export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const links = await getAllLinks();
  if (links.length === 0) {
    return NextResponse.json({ ok: true, pinged: 0, up: 0, down: 0 });
  }

  const CONCURRENCY = 10;
  let up = 0;
  let down = 0;

  for (let i = 0; i < links.length; i += CONCURRENCY) {
    const batch = links.slice(i, i + CONCURRENCY);
    await Promise.all(
      batch.map(async (link) => {
        const result = await pingUrl(link.url);
        if (result.ok) up++;
        else down++;
        await updateLinkResult(link.userEmail, link.id, {
          lastPingedAt: new Date().toISOString(),
          lastStatus: result.ok ? "up" : "down",
          lastStatusCode: result.statusCode,
          lastLatencyMs: result.latencyMs,
          consecutiveFails: result.ok ? 0 : link.consecutiveFails + 1,
        });
      })
    );
  }

  return NextResponse.json({
    ok: true,
    pinged: links.length,
    up,
    down,
    at: new Date().toISOString(),
  });
}

/**
 * POST /api/ping — authenticated "Ping all" from the dashboard.
 * Pings only the signed-in user's own links and returns the fresh list.
 */
export async function POST() {
  const { session, configError } = await getSessionSafe();
  if (configError) return NextResponse.json({ error: configError }, { status: 503 });
  const email = normalizeEmail(session?.user?.email);
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const links = await getUserLinks(email);
  let up = 0;
  let down = 0;
  const now = new Date().toISOString();
  const updated = await Promise.all(
    links.map(async (link) => {
      const result = await pingUrl(link.url);
      if (result.ok) up++;
      else down++;
      return {
        ...link,
        lastPingedAt: now,
        lastStatus: (result.ok ? "up" : "down") as "up" | "down",
        lastStatusCode: result.statusCode,
        lastLatencyMs: result.latencyMs,
        consecutiveFails: result.ok ? 0 : link.consecutiveFails + 1,
      };
    })
  );
  await saveUserLinks(email, updated);
  return NextResponse.json({ ok: true, pinged: updated.length, up, down, links: updated });
}
