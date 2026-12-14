import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { normalizeEmail } from "@/lib/links";
import { getUserLinks, saveUserLinks } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  const email = normalizeEmail(session?.user?.email);
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const links = await getUserLinks(email);
  const next = links.filter((l) => l.id !== params.id);
  if (next.length === links.length) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  await saveUserLinks(email, next);
  return NextResponse.json({ ok: true });
}
