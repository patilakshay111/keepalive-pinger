import { promises as fs } from "fs";
import os from "os";
import path from "path";
import type { MonitoredLink } from "./links";
import { normalizeEmail } from "./links";

/** Supports both the classic Vercel KV vars and the newer Marketplace
 *  Upstash Redis vars — whichever the Storage integration injected. */
function kvConfig(): { url: string; token: string } | null {
  if (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
    return { url: process.env.KV_REST_API_URL, token: process.env.KV_REST_API_TOKEN };
  }
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    return {
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    };
  }
  return null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let kvClient: any | null = null;
async function getKv() {
  if (kvClient) return kvClient;
  const cfg = kvConfig();
  if (!cfg) throw new Error("KV not configured");
  const { createClient } = await import("@vercel/kv");
  kvClient = createClient(cfg);
  return kvClient;
}

// Local dev: persistent file in the repo. Vercel serverless: filesystem is
// read-only except /tmp, so use it as a degraded per-instance store until
// Vercel KV is connected (see README). Never 500s on write.
const DATA_FILE = process.env.VERCEL
  ? path.join(os.tmpdir(), "keepalive-store.json")
  : path.join(process.cwd(), ".data", "store.json");

export function storageMode(): "kv" | "local-file" | "ephemeral-tmp" {
  if (kvConfig()) return "kv";
  return process.env.VERCEL ? "ephemeral-tmp" : "local-file";
}

type FileStore = {
  users: string[];
  linksByUser: Record<string, MonitoredLink[]>;
};

async function readFileStore(): Promise<FileStore> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw) as FileStore;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      linksByUser:
        parsed.linksByUser && typeof parsed.linksByUser === "object"
          ? parsed.linksByUser
          : {},
    };
  } catch {
    return { users: [], linksByUser: {} };
  }
}

async function writeFileStore(store: FileStore): Promise<void> {
  try {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(store, null, 2), "utf-8");
  } catch (err) {
    console.error(
      "[store] file write failed — connect Vercel KV (Storage tab) for persistent storage.",
      err
    );
    throw new Error(
      "Storage unavailable. Connect Vercel KV (Storage → Upstash Redis) and redeploy."
    );
  }
}

const linksKey = (email: string) => `keepalive:links:${normalizeEmail(email)}`;
const USERS_KEY = "keepalive:users";

export async function getUserLinks(email: string): Promise<MonitoredLink[]> {
  const key = normalizeEmail(email);
  if (!key) return [];
  if (kvConfig()) {
    const kv = await getKv();
    const links = (await kv.get(linksKey(key))) as MonitoredLink[] | null;
    return Array.isArray(links) ? links : [];
  }
  const store = await readFileStore();
  return store.linksByUser[key] ?? [];
}

export async function saveUserLinks(
  email: string,
  links: MonitoredLink[]
): Promise<void> {
  const key = normalizeEmail(email);
  if (kvConfig()) {
    const kv = await getKv();
    await kv.set(linksKey(key), links);
    await kv.sadd(USERS_KEY, key);
    return;
  }
  const store = await readFileStore();
  store.linksByUser[key] = links;
  if (!store.users.includes(key)) store.users.push(key);
  await writeFileStore(store);
}

export async function getAllUserEmails(): Promise<string[]> {
  if (kvConfig()) {
    const kv = await getKv();
    const members = (await kv.smembers(USERS_KEY)) as unknown;
    return Array.isArray(members) ? members.filter(Boolean) : [];
  }
  const store = await readFileStore();
  return store.users;
}

export async function getAllLinks(): Promise<MonitoredLink[]> {
  const emails = await getAllUserEmails();
  const out: MonitoredLink[] = [];
  for (const email of emails) {
    const links = await getUserLinks(email);
    out.push(...links);
  }
  return out;
}

/** Used by the pinger to persist one link's fresh status without races. */
export async function updateLinkResult(
  email: string,
  id: string,
  patch: Partial<MonitoredLink>
): Promise<MonitoredLink | null> {
  const links = await getUserLinks(email);
  const idx = links.findIndex((l) => l.id === id);
  if (idx === -1) return null;
  const updated = { ...links[idx], ...patch };
  links[idx] = updated;
  await saveUserLinks(email, links);
  return updated;
}
