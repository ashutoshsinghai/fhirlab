// Anonymous user ID stored in 3 places for durability.
// If any one store still has it, we recover and re-mirror to the others.

const KEY = "fhir-tutor:uid";
const COOKIE = "ft_uid";
const DB = "fhir-tutor";
const STORE = "meta";

function readCookie(): string | null {
  if (typeof document === "undefined") return null;
  const m = document.cookie.match(new RegExp("(?:^|; )" + COOKIE + "=([^;]+)"));
  return m ? decodeURIComponent(m[1]) : null;
}

function writeCookie(uid: string) {
  if (typeof document === "undefined") return;
  // 10 years, SameSite=Lax, path=/
  const maxAge = 60 * 60 * 24 * 365 * 10;
  document.cookie = `${COOKIE}=${encodeURIComponent(uid)}; Max-Age=${maxAge}; Path=/; SameSite=Lax`;
}

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === "undefined") return resolve(null);
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

async function readIdb(): Promise<string | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, "readonly");
      const req = tx.objectStore(STORE).get("uid");
      req.onsuccess = () => resolve((req.result as string) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeIdb(uid: string) {
  const db = await openDb();
  if (!db) return;
  try {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(uid, "uid");
  } catch {
    // ignore
  }
}

function readLs(): string | null {
  if (typeof localStorage === "undefined") return null;
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function writeLs(uid: string) {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(KEY, uid);
  } catch {
    // ignore
  }
}

function genUid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  // fallback
  return "u-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

let cached: string | null = null;

export async function ensureUserId(): Promise<string> {
  if (cached) return cached;
  const fromLs = readLs();
  const fromCookie = readCookie();
  const fromIdb = await readIdb();
  const found = fromLs || fromCookie || fromIdb;
  const uid = found || genUid();
  // Re-mirror to any store that was missing it
  if (!fromLs) writeLs(uid);
  if (!fromCookie) writeCookie(uid);
  if (!fromIdb) await writeIdb(uid);
  cached = uid;
  return uid;
}

export function getCachedUserId(): string | null {
  return cached;
}
