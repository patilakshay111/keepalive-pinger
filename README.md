# KeepAlive — never let Render sleep

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/patilakshay111/keepalive-pinger)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)](https://nextjs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)
![Free tier](https://img.shields.io/badge/cost-%240%20forever-brightgreen)

**Live demo:** https://keepalive-pinger-tan.vercel.app

Add your `*.onrender.com` links once. KeepAlive pings each one **every 5 minutes** so
free-tier services never cold-start. Every Google account gets a **private dashboard** —
no shared lists, no seeing other users' links.

> **100% free stack:** Vercel Hobby ($0) + Upstash Redis free tier ($0) + cron-job.org ($0).
> No Vercel Cron involved — pinging is driven by a free external ticker, so there are
> no plan restrictions.

---

## Screenshots

| Landing (Google sign-in) | Dashboard (your links) |
| --- | --- |
| ![Landing page](docs/screenshots/landing.jpg) | ![Dashboard](docs/screenshots/dashboard.png) |

> To refresh these: open the live site, capture at 1440px (landing, dashboard) and
> 390px (mobile), and save as the filenames above.

---

## Features

- **Official Google sign-in button** (NextAuth v4 + Google OAuth) — white button, brand G logo
- **Per-user private dashboards** — every Google account starts with a blank page
- **+ Add link modal** — Zod-validated, auto-prefixes `https://`, dedupes, 50 links/account cap
- **5-minute pinging** — `HEAD`-first with `GET Range` fallback (~1 KB per ping), 15s timeout, concurrency 10
- **Live status cards** — site favicon, Online/Down/Pending pill, latency, last-checked, fail-streak warning
- **Ping now / Ping all** manual controls + auto-refresh every 60s
- **Graceful misconfiguration UI** — missing env vars render a readable banner naming the exact variable instead of a `digest` 500
- **PWA-ready** — SVG + PNG favicons, Apple touch icon (Add to Home Screen), web manifest, OLED dark theme

## How it works

```
cron-job.org (every 5 min)
   │  GET /api/ping?secret=…
   ▼
Next.js API ──► pings EVERY user's links (HEAD → light GET, 15s timeout, x10 parallel)
   │
   ├──► Upstash Redis (KV_REST_API_* or UPSTASH_REDIS_REST_*) — per-user link lists
   │    (local dev: .data/store.json file · Vercel without KV: /tmp ephemeral + banner)
   │
Dashboard ──► GET /api/links (own links) · POST /api/links (add + immediate ping)
              POST /api/ping-now (single) · POST /api/ping (ping all mine)
              DELETE /api/links/[id]
```

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 14 (App Router) + TypeScript + Tailwind CSS |
| Auth | NextAuth v4 (Auth.js), Google Provider, JWT sessions |
| Storage | `@vercel/kv` — accepts `KV_REST_API_*` **or** `UPSTASH_REDIS_REST_*` |
| Scheduler | cron-job.org (free) hitting `GET /api/ping` — no Vercel Cron |
| Icons | Lucide (no emoji icons) · Inter font · OLED dark theme (`#0F172A`) |
| Validation | Zod on every input |

## Environment variables

| Variable | Where | Required | Notes |
| --- | --- | --- | --- |
| `GOOGLE_CLIENT_ID` | Google Console → Auth Platform → Clients | ✅ | Web client |
| `GOOGLE_CLIENT_SECRET` | same | ✅ | Re-paste after any Reset; no spaces |
| `NEXTAUTH_URL` | Vercel env | ✅ | `https://YOUR-APP.vercel.app` (prod) / `http://localhost:3000` (local) |
| `NEXTAUTH_SECRET` | Vercel env | ✅ | `openssl rand -base64 32` — never commit |
| `CRON_SECRET` | Vercel env + cron-job.org URL | ✅ | `openssl rand -hex 32` — protects `/api/ping` |

### Generate the secrets (Windows PowerShell)

```powershell
# NEXTAUTH_SECRET — paste the output into Vercel
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))

# CRON_SECRET — paste into Vercel AND into the cron-job.org URL
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Git Bash / macOS alternatives: `openssl rand -base64 32` (secret) and
`openssl rand -hex 32` (cron). Generate fresh values for prod — never reuse
your local `.env.local` ones, never commit them.
| `KV_REST_API_URL` / `KV_REST_API_TOKEN` **or** `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Vercel Storage connect | ✅ prod | Auto-injected when you connect Upstash Redis |

## Run locally

```bash
git clone https://github.com/patilakshay111/keepalive-pinger.git
cd keepalive-pinger
cp .env.example .env.local   # then fill the 4 secrets (KV not needed locally)
npm install
npm run dev                  # → http://localhost:3000
```

Google setup (one-time): [console.cloud.google.com](https://console.cloud.google.com) →
new project → **Auth Platform → Get Started** (External) → **Clients → Create Client (Web)** →
origins `http://localhost:3000` + redirect `http://localhost:3000/api/auth/callback/google` →
copy ID + secret into `.env.local` → restart dev server.

## Deploy to production (checklist)

1. **Import repo in Vercel** (framework: Next.js, root: `./`). Ignore any cron warnings — `vercel.json` has no crons.
2. **Storage → Create → Upstash Redis (Free) → Connect** to the project (ticks Production/Preview/Development).
3. **Settings → Environment Variables** — add all 5 vars above (Production checked).
4. Google Console → add prod redirect: `https://YOUR-APP.vercel.app/api/auth/callback/google`. Optional: Branding → home/privacy/terms URLs → **Audience → Publish app** (skips test users; non-sensitive scopes need no verification).
5. **Deployments → Redeploy** (env vars only apply to new deployments).
6. **cron-job.org** → new cronjob → `https://YOUR-APP.vercel.app/api/ping?secret=YOUR_CRON_SECRET` → every 5 min → confirm HTTP 200 in History.
7. Log in → add a link → watch "Checked" stay fresh. Amber banner in dashboard = KV not active yet.

## API reference

| Method & path | Auth | Purpose |
| --- | --- | --- |
| `GET /api/links` | session | List own links |
| `POST /api/links` `{url, name?}` | session | Add link + immediate first ping (201) |
| `DELETE /api/links/[id]` | session | Remove link |
| `POST /api/ping-now` `{id}` | session | Ping one link now |
| `POST /api/ping` | session | Ping all own links (dashboard "Ping all") |
| `GET /api/ping` | `?secret=` / `Bearer` / `x-vercel-cron` | Cron: ping **all** users' links (401 without secret) |

Ping semantics: `HEAD` first (cheap), `GET Range: bytes=0-0` fallback for hosts rejecting HEAD,
15s abort timeout, status/latency/timestamp + `consecutiveFails` written back per link.

## Project structure

```
app/page.tsx                 landing + Google sign-in (+ error/config banners)
app/dashboard/               protected dashboard (cards, stats, + Add modal)
app/api/links[/[id]]         list / add / delete (per-user, authenticated)
app/api/ping(-now)           cron (all users) + manual ping (own links)
app/privacy · app/terms      required for Google Branding publish
lib/auth|store|links|ping    NextAuth options · KV/file store · schemas · pinger
public/                      favicon.svg/pngs, apple-touch-icon, manifest, robots
scripts/make-icons.py        regenerates all PNG icons (stdlib only)
vercel.json                  intentionally cron-free (external ticker instead)
```

## Troubleshooting

| Symptom | Cause → fix |
| --- | --- |
| `NO_SECRET` / page 500 (old builds showed `digest`) | `NEXTAUTH_SECRET` missing on Vercel → add (Production) → Redeploy |
| `invalid_client (client secret is invalid)` | Secret in Vercel ≠ Google client → re-copy (or Reset) → Redeploy |
| `redirect_uri_mismatch` (Google error page) | Add exact prod callback URI to Google client; wait ~5 min |
| Bounced to landing after login (`?error=OAuthCallback`) | Callback failed — banner on page names it; usually items above |
| `Request failed (500)` adding a link | No KV + read-only FS (fixed: `/tmp` fallback; connect KV for real) |
| Amber "Temporary storage" banner | Connect Upstash Redis → Redeploy; banner disappears = persistent |
| Ticker 401s | `?secret=` mismatch with Vercel `CRON_SECRET` |
| `State cookie was missing` | Stale cookies mid-deploy — clear cookies, retry |

## Cost

| Piece | Plan | $ |
| --- | --- | --- |
| Vercel hosting | Hobby | 0 |
| Upstash Redis | Free (~500K cmds/mo; app uses ~10K) | 0 |
| cron-job.org ticker | Free | 0 |

## License

MIT — see [LICENSE](./LICENSE). Copyright (c) 2026 Akshay Patil.
