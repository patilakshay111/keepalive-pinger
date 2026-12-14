# KeepAlive — ping Render links every 5 minutes

Dark OLED ops dashboard. Google login → every user gets a private, blank dashboard → `+ Add link` → Vercel Cron pings all links every 5 min so free-tier services never sleep.

## Stack
- Next.js 14 (App Router) + TypeScript + Tailwind
- Auth.js v4 (`next-auth`) with Google OAuth
- `@vercel/kv` (Upstash Redis) in production · file fallback (`.data/store.json`) for local dev
- No Vercel Cron — pinging is driven by a free external 5-minute ticker hitting
  `GET /api/ping` (see deploy steps). Zero plan restrictions.

## 1. Run locally

```bash
cd keepalive
cp .env.example .env.local
npm install
npm run dev
```

Fill `.env.local`:
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — [Google Cloud Console → Credentials → OAuth client (Web)](https://console.cloud.google.com/apis/credentials). Authorized redirect: `http://localhost:3000/api/auth/callback/google`
- `NEXTAUTH_URL=http://localhost:3000`, `NEXTAUTH_SECRET` (any `openssl rand -base64 32`)
- KV vars optional locally (file store is used). `CRON_SECRET` optional locally.

Open `http://localhost:3000` → Continue with Google → blank dashboard → **+ Add link**.

## 2. Deploy to Vercel (production)

1. Push this folder to GitHub (as its own repo or subfolder).
2. Vercel → New Project → import it. Framework preset: Next.js.
3. **Storage → Create KV (Upstash Redis)** and connect to the project — this populates `KV_REST_API_URL` / `KV_REST_API_TOKEN`. Required: without KV each serverless instance has isolated storage and cron can't see users' links.
4. Environment variables:
   - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (add prod redirect `https://YOUR-APP.vercel.app/api/auth/callback/google` in Google Console)
   - `NEXTAUTH_URL=https://YOUR-APP.vercel.app`, `NEXTAUTH_SECRET`
   - `CRON_SECRET` (e.g. `openssl rand -hex 32`)
5. Deploy. No cron config in `vercel.json` — nothing for any plan to reject.
6. **Set up the 5-minute ticker (required — this is what does the pinging):**
   free account at [cron-job.org](https://cron-job.org) → New cronjob →
   Title `KeepAlive ping`,
   URL `https://YOUR-APP.vercel.app/api/ping?secret=YOUR_CRON_SECRET`, every
   5 minutes. Save, then check History shows HTTP 200. (UptimeRobot with a 5-min
   HTTP monitor works too.)

### Notes
- The 5-minute cadence comes entirely from the external ticker above — the app
  itself is plan-agnostic. The route also accepts
  `Authorization: Bearer YOUR_CRON_SECRET`.

## 3. How pinging works
- `GET /api/ping` loads every user's links, `HEAD`-first with `GET Range: bytes=0-0` fallback, 15s timeout, concurrency 10, `maxDuration 60`.
- Result (`up/down`, status code, latency, timestamp) is written back per link; dashboard polls `/api/links` every 60s.
- Adding a link (`POST /api/links`) validates with Zod, normalizes missing `https://`, dedupes, caps at 50/user, and pings immediately so the card isn't blank.
- `POST /api/ping-now` = manual per-card "Ping now" (authenticated).
- `DELETE /api/links/[id]` removes a link.

## 4. Design system (ui-ux-pro-max)
OLED dark ops theme: bg `#0F172A`, card `#111827`, muted `#1E293B`, border `#334155`, primary `#16A34A`, secondary `#22C55E`, accent `#DC2626`, Inter font, Lucide icons only (no emoji icons), visible focus rings, `prefers-reduced-motion` respected, responsive at 375/768/1024/1440.

## 5. Project layout
```
app/page.tsx                  landing + Google sign-in
app/dashboard/                protected per-user dashboard (+ modal, cards, stats)
app/api/links/route.ts        GET list · POST add+immediate ping
app/api/links/[id]/route.ts   DELETE
app/api/ping/route.ts         cron: ping ALL users' links
app/api/ping-now/route.ts     manual single ping
lib/auth.ts · store.ts · links.ts · ping.ts
vercel.json                   cron schedule
```
