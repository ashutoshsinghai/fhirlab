"use client";

import { openIdb } from "./idb";

const STORE = "console";

export type ConsoleEntry = {
  id: string;            // random uuid
  uid: string;           // learner uid (scopes rows)
  kind: "history" | "saved";
  name?: string;         // for saved
  method: "GET" | "POST" | "PUT" | "DELETE";
  path: string;          // raw path (may contain tokens)
  body?: string;
  createdAt: number;
  // response snapshot (optional, only for history)
  status?: number;
  durationMs?: number;
};

export async function addEntry(entry: ConsoleEntry): Promise<void> {
  const db = await openIdb();
  if (!db) return;
  try {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(entry);
    await new Promise<void>((res, rej) => {
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function listEntries(
  uid: string,
  kind: "history" | "saved",
  limit = 25,
): Promise<ConsoleEntry[]> {
  const db = await openIdb();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, "readonly");
      const idx = tx.objectStore(STORE).index("by_uid_kind_time");
      // range on this uid + kind, newest first via "prev"
      const range = IDBKeyRange.bound(
        [uid, kind, -Infinity],
        [uid, kind, Infinity],
      );
      const req = idx.openCursor(range, "prev");
      const out: ConsoleEntry[] = [];
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor && out.length < limit) {
          out.push(cursor.value as ConsoleEntry);
          cursor.continue();
        } else {
          resolve(out);
        }
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export async function deleteEntry(id: string): Promise<void> {
  const db = await openIdb();
  if (!db) return;
  try {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(id);
  } catch {
    // ignore
  }
}

export async function trimHistory(uid: string, keep = 25): Promise<void> {
  const rows = await listEntries(uid, "history", 1000);
  const extras = rows.slice(keep);
  for (const e of extras) await deleteEntry(e.id);
}

export function newEntryId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto)
    return crypto.randomUUID();
  return "e-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
}
