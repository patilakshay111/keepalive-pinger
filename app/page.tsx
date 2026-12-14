import { redirect } from "next/navigation";
import { getSessionSafe } from "@/lib/auth";
import SignInButton from "./SignInButton";
import { Activity, Timer, ShieldCheck, Plus, ArrowRight, Radio, AlertTriangle } from "lucide-react";

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  OAuthSignin:
    "Google sign-in couldn't start. Usually GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are wrong, or the redirect URI is missing in Google Console.",
  OAuthCallback:
    "Google sent you back but the callback failed. Check the redirect URI matches exactly in Google Console (https://keepalive-pinger-tan.vercel.app/api/auth/callback/google) and NEXTAUTH_URL is https://keepalive-pinger-tan.vercel.app on Vercel.",
  OAuthAccountNotLinked:
    "This email is already linked to a different sign-in method. Use the original method.",
  AccessDenied:
    "Google denied access. If the app isn't published, your email must be in Audience → Test users.",
  Configuration:
    "Server auth is misconfigured. Check the Vercel environment variables.",
};

export default async function Home({
  searchParams,
}: {
  searchParams?: { error?: string };
}) {
  const { session, configError } = await getSessionSafe();
  if (session?.user?.email) redirect("/dashboard");
  const errorCode = searchParams?.error;
  const oauthError = errorCode
    ? (OAUTH_ERROR_MESSAGES[errorCode] ?? `Sign-in failed (code: ${errorCode}). Try again; if it repeats, check the Vercel runtime logs.`)
    : null;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 pb-16 pt-6 sm:px-8">
      {configError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-3 rounded-2xl border border-accent/50 bg-accent/10 px-4 py-3 text-sm"
        >
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-accent" aria-hidden />
          <p className="text-foreground">
            <span className="font-bold">Server misconfigured: </span>
            {configError}
          </p>
        </div>
      )}
      {oauthError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-3 rounded-2xl border border-accent/50 bg-accent/10 px-4 py-3 text-sm"
        >
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-accent" aria-hidden />
          <p className="text-foreground">
            <span className="font-bold">Sign-in failed{errorCode ? ` (${errorCode})` : ""}: </span>
            {oauthError}
          </p>
        </div>
      )}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-black shadow-glow">
            <Activity size={20} strokeWidth={2.5} aria-hidden />
          </span>
          <span className="text-lg font-bold tracking-tight">
            KeepAlive
            <span className="ml-2 rounded-full border border-border bg-muted px-2 py-0.5 align-middle text-[11px] font-medium text-muted-foreground">
              for Render
            </span>
          </span>
        </div>
        <SignInButton compact />
      </header>

      <section className="mt-14 grid items-center gap-10 lg:mt-20 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            <span className="h-2 w-2 rounded-full bg-secondary text-secondary pulse-dot" />
            Live pinger · every 5 minutes · <span className="text-foreground">free-tier friendly</span>
          </p>
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
            Never let your
            <span className="text-secondary"> Render apps </span>
            fall asleep.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Paste your <span className="text-foreground">.onrender.com</span> links once.
            KeepAlive pings each one every 5 minutes so cold starts disappear —
            each user gets a private dashboard.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <SignInButton />
            <a
              href="#how"
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-border bg-muted px-5 py-3 text-sm font-semibold text-foreground transition hover:border-ring hover:bg-[#243049]"
            >
              How it works <ArrowRight size={16} aria-hidden />
            </a>
          </div>

          <dl className="mt-10 grid max-w-xl grid-cols-3 gap-3">
            {[
              { k: "5 min", v: "ping cadence" },
              { k: "~1 KB", v: "per ping (HEAD)" },
              { k: "24/7", v: "auto-ping ticker" },
            ].map((s) => (
              <div key={s.v} className="rounded-2xl border border-border bg-card p-4">
                <dt className="text-xl font-extrabold text-secondary">{s.k}</dt>
                <dd className="mt-1 text-xs text-muted-foreground">{s.v}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Live preview panel */}
        <div className="rounded-3xl border border-border bg-card p-5 card-glow sm:p-6" aria-label="Live status preview">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Radio size={16} className="text-secondary" aria-hidden /> Live status
            </p>
            <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] text-muted-foreground">
              demo data
            </span>
          </div>
          <div className="mt-4 space-y-3">
            {[
              { name: "my-api.onrender.com", ms: 320, up: true },
              { name: "portfolio.onrender.com", ms: 410, up: true },
              { name: "worker.onrender.com", ms: null, up: false },
            ].map((r) => (
              <div
                key={r.name}
                className="flex items-center justify-between rounded-2xl border border-border bg-muted/60 px-4 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${r.up ? "bg-secondary" : "bg-accent"}`}
                    aria-hidden
                  />
                  <span className="truncate text-sm font-medium">{r.name}</span>
                </div>
                <span className={`text-xs font-semibold ${r.up ? "text-secondary" : "text-accent"}`}>
                  {r.up ? `${r.ms} ms` : "down"}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-2xl border border-dashed border-border bg-background px-4 py-3 text-sm text-muted-foreground">
            <Plus size={16} aria-hidden />
            Your links appear here after login…
          </div>
        </div>
      </section>

      <section id="how" className="mt-16 grid gap-4 md:grid-cols-3">
        {[
          {
            icon: <ShieldCheck size={20} aria-hidden />,
            t: "1. Sign in with Google",
            d: "Every Google account gets its own blank, private dashboard. No shared lists.",
          },
          {
            icon: <Plus size={20} aria-hidden />,
            t: "2. Tap + and add links",
            d: "Paste any https URL. We validate it, store it per-user, and show live status.",
          },
          {
            icon: <Timer size={20} aria-hidden />,
            t: "3. We ping every 5 min",
            d: "A Vercel Cron hits /api/ping (HEAD-first, ~1KB). Render never idles out.",
          },
        ].map((s) => (
          <article key={s.t} className="rounded-3xl border border-border bg-card p-6">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-muted text-secondary">
              {s.icon}
            </span>
            <h2 className="mt-4 font-bold">{s.t}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.d}</p>
          </article>
        ))}
      </section>

      <footer className="mt-14 flex flex-col items-start justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
        <p>KeepAlive · NextAuth + KV + external 5-min ticker · production-ready.</p>
        <p>Hobby plan note: Vercel limits crons — use the README external-cron fallback if needed.</p>
      </footer>
    </main>
  );
}
