import { redirect } from "next/navigation";
import { getSessionSafe } from "@/lib/auth";
import { getUserLinks, storageMode } from "@/lib/store";
import DashboardClient from "./DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { session, configError } = await getSessionSafe();

  if (configError) {
    return (
      <main className="mx-auto grid min-h-screen w-full max-w-2xl place-items-center px-5">
        <div
          role="alert"
          className="rounded-3xl border border-accent/50 bg-card p-8 text-center"
        >
          <h1 className="text-xl font-bold">Server misconfigured</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {configError}
          </p>
        </div>
      </main>
    );
  }

  if (!session?.user?.email) redirect("/");

  const initialLinks = await getUserLinks(session.user.email);

  return (
    <DashboardClient
      user={{
        name: session.user.name ?? null,
        email: session.user.email,
        image: session.user.image ?? null,
      }}
      initialLinks={initialLinks}
      ephemeralStorage={storageMode() === "ephemeral-tmp"}
    />
  );
}
