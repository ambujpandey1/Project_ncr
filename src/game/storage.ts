import type { GameSettings, SaveGamePayload } from "./types";

const SETTINGS_KEY = "project-ncr:settings:v1";
const SAVE_FALLBACK_KEY = "project-ncr:save:v1";
const IDB_NAME = "project-ncr-db";
const IDB_STORE = "saves";

export function loadLocalSettings(): Partial<GameSettings> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    return raw ? (JSON.parse(raw) as Partial<GameSettings>) : null;
  } catch {
    return null;
  }
}

export function saveLocalSettings(settings: GameSettings) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveGameToIndexedDb(payload: SaveGamePayload): Promise<boolean> {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(SAVE_FALLBACK_KEY, JSON.stringify(payload));
  } catch {
    // fallback handled by IDB
  }
  const db = await openDb();
  if (!db) return true;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put(payload, "primary");
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function loadGameFromIndexedDb(): Promise<SaveGamePayload | null> {
  if (typeof window === "undefined") return null;
  const db = await openDb();
  if (db) {
    const idbResult = await new Promise<SaveGamePayload | null>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, "readonly");
        const req = tx.objectStore(IDB_STORE).get("primary");
        req.onsuccess = () => resolve((req.result as SaveGamePayload) ?? null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    if (idbResult) return idbResult;
  }
  try {
    const raw = window.localStorage.getItem(SAVE_FALLBACK_KEY);
    return raw ? (JSON.parse(raw) as SaveGamePayload) : null;
  } catch {
    return null;
  }
}

export async function clearLocalSave(): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SAVE_FALLBACK_KEY);
  } catch {
    // ignore
  }
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).delete("primary");
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}
