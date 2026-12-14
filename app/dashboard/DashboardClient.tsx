"use client";

import { signOut } from "next-auth/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Plus,
  Trash2,
  Zap,
  LogOut,
  X,
  Loader2,
  Globe,
  Check,
  Copy,
  RefreshCw,
  Gauge,
  CircleCheck,
  CircleX,
} from "lucide-react";
import type { MonitoredLink } from "@/lib/links";
import { timeAgo } from "@/lib/links";

type Props = {
  user: { name: string | null; email: string; image: string | null };
  initialLinks: MonitoredLink[];
  ephemeralStorage: boolean;
};

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `Request failed (${res.status})`);
  return data as T;
}

function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url.replace(/^https?:\/\//, "").split("/")[0];
  }
}

function SiteFavicon({ url }: { url: string }) {
  const [failed, setFailed] = useState(false);
  const host = hostnameOf(url);
  if (!host || failed) {
    return <Globe size={18} className="text-muted-foreground" aria-hidden />;
  }
  return (
    <img
      src={`https://www.google.com/s2/favicons?domain=${host}&sz=64`}
      alt=""
      width={18}
      height={18}
      loading="lazy"
      referrerPolicy="no-referrer"
      className="h-[18px] w-[18px] rounded-[4px]"
      onError={() => setFailed(true)}
    />
  );
}

function StatusPill({ link }: { link: MonitoredLink }) {
  const styles =
    link.lastStatus === "up"
      ? "border-secondary/30 bg-secondary/10 text-secondary"
      : link.lastStatus === "down"
        ? "border-accent/40 bg-accent/10 text-accent"
        : "border-border bg-muted text-muted-foreground";
  const dot =
    link.lastStatus === "up"
      ? "bg-secondary"
      : link.lastStatus === "down"
        ? "bg-accent"
        : "bg-muted-foreground";
  const label =
    link.lastStatus === "up"
      ? `Online${link.lastStatusCode ? ` · ${link.lastStatusCode}` : ""}`
      : link.lastStatus === "down"
        ? `Down${link.lastStatusCode ? ` · ${link.lastStatusCode}` : ""}`
        : "Pending";
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${styles}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden />
      {label}
    </span>
  );
}

export default function DashboardClient({ user, initialLinks, ephemeralStorage }: Props) {
  const [links, setLinks] = useState<MonitoredLink[]>(initialLinks);
  const [modalOpen, setModalOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [pingingId, setPingingId] = useState<string | null>(null);
  const [pingingAll, setPingingAll] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const data = await api<{ links: MonitoredLink[] }>("/api/links");
      setLinks(data.links);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not refresh");
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const t = setInterval(() => void refresh(), 60_000);
    return () => clearInterval(t);
  }, [refresh]);

  const stats = useMemo(() => {
    const total = links.length;
    const up = links.filter((l) => l.lastStatus === "up").length;
    const down = links.filter((l) => l.lastStatus === "down").length;
    const lat = links
      .map((l) => l.lastLatencyMs)
      .filter((v): v is number => typeof v === "number");
    const avg = lat.length ? Math.round(lat.reduce((a, b) => a + b, 0) / lat.length) : null;
    return { total, up, down, avg };
  }, [links]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const data = await api<{ link: MonitoredLink }>("/api/links", {
        method: "POST",
        body: JSON.stringify({ url, name }),
      });
      setLinks((prev) => [data.link, ...prev]);
      setUrl("");
      setName("");
      setModalOpen(false);
      setNotice(`Added — first ping ${data.link.lastStatus === "up" ? "succeeded" : "scheduled"}.`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not add link");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Remove this link from KeepAlive?")) return;
    try {
      await api(`/api/links/${id}`, { method: "DELETE" });
      setLinks((prev) => prev.filter((l) => l.id !== id));
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Delete failed");
    }
  }

  async function handlePingNow(id: string) {
    setPingingId(id);
    try {
      const data = await api<{ link: MonitoredLink }>("/api/ping-now", {
        method: "POST",
        body: JSON.stringify({ id }),
      });
      setLinks((prev) => prev.map((l) => (l.id === id ? data.link : l)));
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Ping failed");
    } finally {
      setPingingId(null);
    }
  }

  async function handlePingAll() {
    setPingingAll(true);
    try {
      const data = await api<{ links: MonitoredLink[] }>("/api/ping", { method: "POST" });
      setLinks(data.links);
      setNotice(`Pinged ${data.links.length} link${data.links.length === 1 ? "" : "s"}.`);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Ping all failed");
    } finally {
      setPingingAll(false);
    }
  }

  async function copyUrl(link: MonitoredLink) {
    try {
      await navigator.clipboard.writeText(link.url);
      setCopiedId(link.id);
      setTimeout(() => setCopiedId((c) => (c === link.id ? null : c)), 1500);
    } catch {
      setNotice("Copy failed — long-press the link instead.");
    }
  }

  const initial = (user.name ?? user.email).trim().charAt(0).toUpperCase() || "K";

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-5 pb-20 pt-6 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-black shadow-glow">
            <Activity size={20} strokeWidth={2.5} aria-hidden />
          </span>
          <div>
            <h1 className="text-lg font-bold leading-tight">KeepAlive</h1>
            <p className="max-w-[60vw] truncate text-xs text-muted-foreground">
              {user.name ? `${user.name} · ` : ""}
              {user.email}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {links.length > 0 && (
            <button
              type="button"
              onClick={() => void handlePingAll()}
              disabled={pingingAll}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2 text-sm font-semibold transition hover:border-ring disabled:cursor-wait disabled:opacity-60"
            >
              {pingingAll ? (
                <Loader2 size={15} className="animate-spin" aria-hidden />
              ) : (
                <Zap size={15} className="text-secondary" aria-hidden />
              )}
              {pingingAll ? "Pinging…" : "Ping all"}
            </button>
          )}
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={refreshing}
            title="Refresh statuses"
            aria-label="Refresh statuses"
            className="grid h-9 w-9 cursor-pointer place-items-center rounded-xl border border-border bg-card transition hover:border-ring disabled:opacity-60"
          >
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-black transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Plus size={16} strokeWidth={2.75} aria-hidden /> Add link
          </button>
          {user.image ? (
            <img
              src={user.image}
              alt={user.name ?? user.email}
              title={user.email}
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-xl border border-border object-cover"
            />
          ) : (
            <span
              title={user.email}
              className="grid h-9 w-9 place-items-center rounded-xl border border-border bg-muted text-sm font-bold text-secondary"
            >
              {initial}
            </span>
          )}
          <button
            type="button"
            onClick={() => void signOut({ callbackUrl: "/" })}
            title="Sign out"
            aria-label="Sign out"
            className="grid h-9 w-9 cursor-pointer place-items-center rounded-xl border border-border bg-card transition hover:border-accent hover:text-accent"
          >
            <LogOut size={16} aria-hidden />
          </button>
        </div>
      </header>

      {ephemeralStorage && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm"
        >
          <Globe size={18} className="mt-0.5 shrink-0 text-amber-400" aria-hidden />
          <p className="text-foreground">
            <span className="font-bold">Temporary storage: </span>
            Vercel KV isn&apos;t connected, so links live in temporary instance memory
            and can vanish on redeploys. Connect it in Vercel → Storage → Upstash
            Redis/KV, then redeploy.
          </p>
        </div>
      )}

      {notice && (
        <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-sm">
          <span className="text-muted-foreground">{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss"
            className="cursor-pointer rounded-lg p-1 hover:bg-muted"
          >
            <X size={15} aria-hidden />
          </button>
        </div>
      )}

      <section className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Overview">
        {[
          { label: "Monitored", value: String(stats.total), icon: <Globe size={16} aria-hidden /> },
          { label: "Online", value: String(stats.up), icon: <CircleCheck size={16} aria-hidden /> },
          { label: "Down", value: String(stats.down), icon: <CircleX size={16} aria-hidden /> },
          {
            label: "Avg latency",
            value: stats.avg == null ? "—" : `${stats.avg} ms`,
            icon: <Gauge size={16} aria-hidden />,
          },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-border bg-card p-4">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-muted text-secondary">
              {s.icon}
            </span>
            <p className="mt-2 text-2xl font-extrabold">{s.value}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </section>

      <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
        <Zap size={13} className="text-secondary" aria-hidden />
        KeepAlive pings every link every 5 minutes · statuses refresh here every 60s
      </p>

      {links.length === 0 ? (
        <section className="mt-8 grid place-items-center rounded-3xl border border-dashed border-border bg-card/50 px-6 py-16 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-muted text-secondary">
            <Globe size={26} aria-hidden />
          </span>
          <h2 className="mt-5 text-xl font-bold">Your dashboard is blank — that&apos;s expected</h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            Every Google account starts empty. Tap the <span className="font-semibold text-foreground">+ Add link</span>{" "}
            button and paste your first <span className="text-foreground">.onrender.com</span> URL.
          </p>
          <p className="mt-3 rounded-xl border border-border bg-background px-3 py-2 font-mono text-xs text-secondary">
            e.g. https://my-api.onrender.com
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-black transition hover:brightness-110"
          >
            <Plus size={16} strokeWidth={2.75} aria-hidden /> Add your first link
          </button>
        </section>
      ) : (
        <section className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {links.map((link) => (
            <article
              key={link.id}
              className="flex flex-col rounded-3xl border border-border bg-card p-5 transition hover:border-ring/60"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-muted">
                    <SiteFavicon url={link.url} />
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-bold" title={link.name}>
                      {link.name}
                    </h2>
                    <div className="flex items-center gap-1">
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        className="block truncate text-xs text-muted-foreground underline-offset-2 hover:underline"
                        title={link.url}
                      >
                        {hostnameOf(link.url)}
                      </a>
                      <button
                        type="button"
                        onClick={() => void copyUrl(link)}
                        title="Copy URL"
                        aria-label={`Copy URL of ${link.name}`}
                        className="cursor-pointer rounded p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                      >
                        {copiedId === link.id ? (
                          <Check size={13} className="text-secondary" aria-hidden />
                        ) : (
                          <Copy size={13} aria-hidden />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <StatusPill link={link} />
                  <button
                    type="button"
                    onClick={() => void handleDelete(link.id)}
                    title="Remove"
                    aria-label={`Remove ${link.name}`}
                    className="cursor-pointer rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted hover:text-accent"
                  >
                    <Trash2 size={15} aria-hidden />
                  </button>
                </div>
              </div>

              <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-muted/70 px-2 py-2.5">
                  <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">Latency</dt>
                  <dd className="mt-0.5 text-xs font-bold">
                    {link.lastLatencyMs == null ? "—" : `${link.lastLatencyMs} ms`}
                  </dd>
                </div>
                <div className="rounded-xl bg-muted/70 px-2 py-2.5">
                  <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">Checked</dt>
                  <dd className="mt-0.5 text-xs font-bold">{timeAgo(link.lastPingedAt)}</dd>
                </div>
                <div className="rounded-xl bg-muted/70 px-2 py-2.5">
                  <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">Added</dt>
                  <dd className="mt-0.5 text-xs font-bold">{timeAgo(link.createdAt)}</dd>
                </div>
              </dl>

              {link.lastStatus === "down" && link.consecutiveFails > 0 && (
                <p className="mt-2 text-[11px] font-medium text-accent">
                  Unreachable for {link.consecutiveFails} check{link.consecutiveFails === 1 ? "" : "s"} in a row
                </p>
              )}

              <button
                type="button"
                disabled={pingingId === link.id}
                onClick={() => void handlePingNow(link.id)}
                className="mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-border bg-muted px-4 py-2.5 text-xs font-bold transition hover:border-ring hover:bg-[#243049] disabled:cursor-wait disabled:opacity-60"
              >
                {pingingId === link.id ? (
                  <Loader2 size={14} className="animate-spin" aria-hidden />
                ) : (
                  <Zap size={14} className="text-secondary" aria-hidden />
                )}
                {pingingId === link.id ? "Pinging…" : "Ping now"}
              </button>
            </article>
          ))}
        </section>
      )}

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add a new link"
          className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4"
          onClick={() => !saving && setModalOpen(false)}
        >
          <form
            onSubmit={handleAdd}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-glow"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold">Add a link</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  We&apos;ll ping it every 5 minutes from now on.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => !saving && setModalOpen(false)}
                className="cursor-pointer rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X size={16} aria-hidden />
              </button>
            </div>

            <label className="mt-5 block text-xs font-semibold text-muted-foreground" htmlFor="ka-url">
              Service URL *
            </label>
            <input
              id="ka-url"
              type="url"
              required
              autoFocus
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://my-api.onrender.com"
              inputMode="url"
              className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-3 text-sm outline-none transition placeholder:text-muted-foreground/60 focus:border-ring"
            />

            <p className="mt-1.5 font-mono text-[11px] text-muted-foreground">
              e.g. <span className="text-secondary">https://my-api.onrender.com</span>
            </p>
            <details className="mt-2.5 rounded-xl border border-border bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
              <summary className="cursor-pointer font-semibold text-foreground">
                Where do I find my URL?
              </summary>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 leading-relaxed">
                <li>
                  <span className="font-semibold text-foreground">Render:</span> open your
                  dashboard → your Web Service → copy the{" "}
                  <span className="text-foreground">.onrender.com</span> URL shown at the top.
                </li>
                <li>
                  <span className="font-semibold text-foreground">Any host works:</span> Railway,
                  Fly.io, Koyeb… paste any public <span className="text-foreground">https://</span> URL.
                </li>
                <li>
                  Tip: your app&apos;s root or a lightweight{" "}
                  <span className="text-foreground">/health</span> endpoint is ideal — each ping
                  downloads only ~1 KB.
                </li>
              </ul>
            </details>

            <label className="mt-4 block text-xs font-semibold text-muted-foreground" htmlFor="ka-name">
              Friendly name <span className="font-normal">(optional)</span>
            </label>
            <input
              id="ka-name"
              type="text"
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My Render API"
              className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-3 text-sm outline-none transition placeholder:text-muted-foreground/60 focus:border-ring"
            />

            {formError && (
              <p role="alert" className="mt-3 rounded-xl border border-accent/40 bg-accent/10 px-3 py-2 text-xs text-accent">
                {formError}
              </p>
            )}

            <div className="mt-6 flex gap-2.5">
              <button
                type="button"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                className="flex-1 cursor-pointer rounded-xl border border-border bg-muted px-4 py-3 text-sm font-semibold transition hover:bg-[#243049] disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || !url.trim()}
                className="flex flex-[2] cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-black transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60"
              >
                {saving ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Plus size={15} strokeWidth={3} aria-hidden />}
                {saving ? "Adding & pinging…" : "Add & ping now"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
