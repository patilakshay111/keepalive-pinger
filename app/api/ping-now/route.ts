import { NextResponse } from "next/server";
import { getSessionSafe } from "@/lib/auth";
import { normalizeEmail } from "@/lib/links";
import { getUserLinks, saveUserLinks } from "@/lib/store";
import { pingUrl } from "@/lib/ping";
import { z } from "zod";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const Body = z.object({ id: z.string().min(1) });

/** Manual "Ping now" from the dashboard (per-user, authenticated). */
export async function POST(req: Request) {
  const { session, configError } = await getSessionSafe();
  if (configError) return NextResponse.json({ error: configError }, { status: 503 });
  const email = normalizeEmail(session?.user?.email);
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const parsed = Body.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const links = await getUserLinks(email);
  const idx = links.findIndex((l) => l.id === parsed.data.id);
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const result = await pingUrl(links[idx].url);
  const updated = {
    ...links[idx],
    lastPingedAt: new Date().toISOString(),
    lastStatus: (result.ok ? "up" : "down") as "up" | "down",
    lastStatusCode: result.statusCode,
    lastLatencyMs: result.latencyMs,
    consecutiveFails: result.ok ? 0 : links[idx].consecutiveFails + 1,
  };
  links[idx] = updated;
  await saveUserLinks(email, links);
  return NextResponse.json({ link: updated });
}
