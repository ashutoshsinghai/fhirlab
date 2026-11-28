"use client";

// Centralized IndexedDB opener. Every store the app uses must be
// created here. Bumping the version here triggers onupgradeneeded for
// all callers.

export const IDB_NAME = "fhir-tutor";
export const IDB_VERSION = 2;

export function openIdb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === "undefined") return resolve(null);
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("meta")) {
        db.createObjectStore("meta");
      }
      if (!db.objectStoreNames.contains("console")) {
        const s = db.createObjectStore("console", { keyPath: "id" });
        s.createIndex("by_uid_kind_time", ["uid", "kind", "createdAt"]);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
    req.onblocked = () => resolve(null);
  });
}
