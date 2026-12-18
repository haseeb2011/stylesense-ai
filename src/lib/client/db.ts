"use client";

import {
  ActivityEntry,
  SavedLookItem,
  SkincareAnalysisRecord,
  StoredAccountRecord,
  UploadedPhoto,
  UserProfile,
} from "@/types/stylesense";

const DB_NAME = "stylesense-ai-db";
const DB_VERSION = 1;

const STORES = {
  accounts: "accounts",
  photos: "photos",
  savedLooks: "savedLooks",
  skincareRecords: "skincareRecords",
  activities: "activities",
} as const;

type StoreName = (typeof STORES)[keyof typeof STORES];

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB is unavailable in this browser."));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORES.accounts)) {
        const s = db.createObjectStore(STORES.accounts, { keyPath: "id" });
        s.createIndex("email", "email", { unique: true });
      }
      if (!db.objectStoreNames.contains(STORES.photos)) {
        const s = db.createObjectStore(STORES.photos, { keyPath: "id" });
        s.createIndex("userId", "userId", { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.savedLooks)) {
        const s = db.createObjectStore(STORES.savedLooks, { keyPath: "id" });
        s.createIndex("userId", "userId", { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.skincareRecords)) {
        const s = db.createObjectStore(STORES.skincareRecords, { keyPath: "id" });
        s.createIndex("userId", "userId", { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.activities)) {
        const s = db.createObjectStore(STORES.activities, { keyPath: "id" });
        s.createIndex("userId", "userId", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Failed to open IndexedDB."));
  });
}

async function putRecord<T>(storeName: StoreName, value: T): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error("IndexedDB write error"));
  });
}

async function deleteRecord(storeName: StoreName, id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error("IndexedDB delete error"));
  });
}

async function getByIndex<T>(storeName: StoreName, indexName: string, key: string): Promise<T[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const idx = tx.objectStore(storeName).index(indexName);
    const req = idx.getAll(key);
    req.onsuccess = () => resolve((req.result || []) as T[]);
    req.onerror = () => reject(req.error || new Error("IndexedDB read error"));
  });
}

async function getById<T>(storeName: StoreName, id: string): Promise<T | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const req = tx.objectStore(storeName).get(id);
    req.onsuccess = () => resolve((req.result as T) || null);
    req.onerror = () => reject(req.error || new Error("IndexedDB read error"));
  });
}

export const dbClient = {
  async saveAccount(account: StoredAccountRecord): Promise<void> {
    await putRecord(STORES.accounts, account);
  },

  async findAccountByEmail(email: string): Promise<StoredAccountRecord | null> {
    const normalized = email.trim().toLowerCase();
    const list = await getByIndex<StoredAccountRecord>(STORES.accounts, "email", normalized);
    return list[0] || null;
  },

  async getAccountById(userId: string): Promise<StoredAccountRecord | null> {
    return getById<StoredAccountRecord>(STORES.accounts, userId);
  },

  async updateProfile(userId: string, profile: UserProfile): Promise<void> {
    const existing = await getById<StoredAccountRecord>(STORES.accounts, userId);
    if (!existing) return;
    existing.profile = { ...profile, updatedAt: new Date().toISOString() };
    existing.name = profile.name;
    await putRecord(STORES.accounts, existing);
  },

  async savePhoto(photo: UploadedPhoto): Promise<void> {
    await putRecord(STORES.photos, photo);
  },

  async listPhotos(userId: string): Promise<UploadedPhoto[]> {
    const rows = await getByIndex<UploadedPhoto>(STORES.photos, "userId", userId);
    return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async deletePhoto(id: string): Promise<void> {
    await deleteRecord(STORES.photos, id);
  },

  async saveLook(look: SavedLookItem): Promise<void> {
    await putRecord(STORES.savedLooks, look);
  },

  async listSavedLooks(userId: string): Promise<SavedLookItem[]> {
    const rows = await getByIndex<SavedLookItem>(STORES.savedLooks, "userId", userId);
    return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async deleteSavedLook(id: string): Promise<void> {
    await deleteRecord(STORES.savedLooks, id);
  },

  async saveSkincareRecord(record: SkincareAnalysisRecord): Promise<void> {
    await putRecord(STORES.skincareRecords, record);
  },

  async listSkincareRecords(userId: string): Promise<SkincareAnalysisRecord[]> {
    const rows = await getByIndex<SkincareAnalysisRecord>(STORES.skincareRecords, "userId", userId);
    return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async deleteSkincareRecord(id: string): Promise<void> {
    await deleteRecord(STORES.skincareRecords, id);
  },

  async logActivity(entry: Omit<ActivityEntry, "id" | "createdAt">): Promise<void> {
    const full: ActivityEntry = {
      ...entry,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    await putRecord(STORES.activities, full);
  },

  async listActivities(userId: string): Promise<ActivityEntry[]> {
    const rows = await getByIndex<ActivityEntry>(STORES.activities, "userId", userId);
    return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 30);
  },
};
