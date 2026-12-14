import { NextResponse } from "next/server";
import { getSessionSafe } from "@/lib/auth";
import { CreateLinkSchema, displayNameFor, linkId, normalizeEmail } from "@/lib/links";
import { getUserLinks, saveUserLinks } from "@/lib/store";
import { pingUrl } from "@/lib/ping";

export const dynamic = "force-dynamic";

export async function GET() {
  const { session, configError } = await getSessionSafe();
  if (configError) return NextResponse.json({ error: configError }, { status: 503 });
  const email = normalizeEmail(session?.user?.email);
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const links = await getUserLinks(email);
  return NextResponse.json({ links });
}

export async function POST(req: Request) {
  const { session, configError } = await getSessionSafe();
  if (configError) return NextResponse.json({ error: configError }, { status: 503 });
  const email = normalizeEmail(session?.user?.email);
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const parsed = CreateLinkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const existing = await getUserLinks(email);
  if (existing.length >= 50) {
    return NextResponse.json({ error: "Limit reached (50 links per account)." }, { status: 400 });
  }
  if (existing.some((l) => l.url.toLowerCase() === parsed.data.url.toLowerCase())) {
    return NextResponse.json({ error: "That URL is already monitored." }, { status: 409 });
  }

  // Immediate first ping so the card never sits blank.
  const first = await pingUrl(parsed.data.url);
  const link = {
    id: linkId(),
    url: parsed.data.url,
    name: displayNameFor(parsed.data.url, parsed.data.name),
    userEmail: email,
    createdAt: new Date().toISOString(),
    lastPingedAt: new Date().toISOString(),
    lastStatus: (first.ok ? "up" : "down") as "up" | "down",
    lastStatusCode: first.statusCode,
    lastLatencyMs: first.latencyMs,
    consecutiveFails: first.ok ? 0 : 1,
  };

  await saveUserLinks(email, [link, ...existing]);
  return NextResponse.json({ link }, { status: 201 });
}
