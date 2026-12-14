import { z } from "zod";

export const MonitoredLinkSchema = z.object({
  id: z.string(),
  url: z.string().url(),
  name: z.string().min(1).max(80),
  userEmail: z.string().email(),
  createdAt: z.string(),
  lastPingedAt: z.string().nullable().default(null),
  lastStatus: z.union([z.literal("up"), z.literal("down"), z.literal("unknown")]).default("unknown"),
  lastStatusCode: z.number().nullable().default(null),
  lastLatencyMs: z.number().nullable().default(null),
  consecutiveFails: z.number().default(0),
});

export type MonitoredLink = z.infer<typeof MonitoredLinkSchema>;

export const CreateLinkSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, "URL is required")
    .transform((v) => (v.startsWith("http://") || v.startsWith("https://") ? v : `https://${v}`))
    .pipe(z.string().url("Enter a valid URL, e.g. https://my-api.onrender.com")),
  name: z.string().trim().max(80).optional().default(""),
});

export function normalizeEmail(email: string | null | undefined): string {
  return (email ?? "").trim().toLowerCase();
}

export function linkId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function displayNameFor(url: string, fallback = ""): string {
  if (fallback.trim()) return fallback.trim().slice(0, 80);
  try {
    return new URL(url).hostname;
  } catch {
    return url.slice(0, 80);
  }
}

export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return "never";
  const diff = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diff)) return "never";
  const s = Math.floor(diff / 1000);
  if (s < 10) return "just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}
