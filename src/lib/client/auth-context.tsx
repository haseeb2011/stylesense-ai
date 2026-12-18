"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { dbClient } from "./db";
import {
  ActivityEntry,
  SavedLookItem,
  SkincareAnalysisRecord,
  StoredAccountRecord,
  UploadedPhoto,
  UserProfile,
} from "@/types/stylesense";

const ACTIVE_USER_KEY = "stylesense_active_user_id";

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  photos: UploadedPhoto[];
  savedLooks: SavedLookItem[];
  skincareRecords: SkincareAnalysisRecord[];
  activities: ActivityEntry[];
  register: (input: {
    name: string;
    email: string;
    password: string;
    profilePatch?: Partial<UserProfile>;
  }) => Promise<void>;
  login: (input: { email: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  addPhoto: (photo: Omit<UploadedPhoto, "id" | "userId" | "createdAt">) => Promise<UploadedPhoto>;
  removePhoto: (id: string) => Promise<void>;
  saveLook: (look: Omit<SavedLookItem, "id" | "userId" | "createdAt">) => Promise<SavedLookItem>;
  removeLook: (id: string) => Promise<void>;
  addSkincareRecord: (
    rec: Omit<SkincareAnalysisRecord, "id" | "userId" | "createdAt">
  ) => Promise<SkincareAnalysisRecord>;
  removeSkincareRecord: (id: string) => Promise<void>;
  recordActivity: (studio: string, action: string, detail: string) => Promise<void>;
  getAiHeaders: () => Record<string, string>;
  refreshWorkspace: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function createDefaultProfile(
  id: string,
  email: string,
  name: string,
  patch?: Partial<UserProfile>
): UserProfile {
  const now = new Date().toISOString();
  return {
    id,
    email,
    name,
    genderPresentation: "all",
    ageRange: "25–34",
    preferredClothingStyles: ["Minimalist Editorial", "Classic Tailored"],
    preferredHairstyles: ["Layered Waves", "Textured Crop"],
    preferredColors: ["Warm Ivory", "Camel & Beige", "Charcoal", "Muted Rose"],
    budgetPreference: "mid-range",
    occasionPreferences: ["Daily Editorial", "Office & Business"],
    skincareConcerns: ["Dryness & Dehydration"],
    skinTypePreference: "Combination / Balanced",
    stylingGoals: ["Build a cohesive capsule wardrobe", "Test new hairstyles before salon cut"],
    preferredTryOnEngine: "free-gradio",
    createdAt: now,
    updatedAt: now,
    ...patch,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [photos, setPhotos] = useState<UploadedPhoto[]>([]);
  const [savedLooks, setSavedLooks] = useState<SavedLookItem[]>([]);
  const [skincareRecords, setSkincareRecords] = useState<SkincareAnalysisRecord[]>([]);
  const [activities, setActivities] = useState<ActivityEntry[]>([]);

  const loadUserWorkspace = useCallback(async (userId: string) => {
    const [account, p, l, s, a] = await Promise.all([
      dbClient.getAccountById(userId),
      dbClient.listPhotos(userId),
      dbClient.listSavedLooks(userId),
      dbClient.listSkincareRecords(userId),
      dbClient.listActivities(userId),
    ]);
    if (account) {
      setUser(account.profile);
      setPhotos(p);
      setSavedLooks(l);
      setSkincareRecords(s);
      setActivities(a);
      return true;
    }
    return false;
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        const json = (await res.json()) as {
          authenticated?: boolean;
          session?: { userId: string } | null;
        };
        const storedId =
          json.authenticated && json.session?.userId
            ? json.session.userId
            : typeof window !== "undefined"
              ? window.localStorage.getItem(ACTIVE_USER_KEY)
              : null;

        if (storedId && active) {
          const ok = await loadUserWorkspace(storedId);
          if (!ok && typeof window !== "undefined") {
            window.localStorage.removeItem(ACTIVE_USER_KEY);
          }
        }
      } catch {
        // Ignore startup error
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadUserWorkspace]);

  const refreshWorkspace = useCallback(async () => {
    if (!user) return;
    await loadUserWorkspace(user.id);
  }, [user, loadUserWorkspace]);

  const register = useCallback(
    async ({
      name,
      email,
      password,
      profilePatch,
    }: {
      name: string;
      email: string;
      password: string;
      profilePatch?: Partial<UserProfile>;
    }) => {
      const normalizedEmail = email.trim().toLowerCase();
      const existing = await dbClient.findAccountByEmail(normalizedEmail);
      if (existing) {
        throw new Error("An account with this email already exists on this browser. Please sign in.");
      }

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email: normalizedEmail, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Registration failed.");
      }

      const profile = createDefaultProfile(data.userId, normalizedEmail, name.trim(), profilePatch);
      const record: StoredAccountRecord = {
        id: data.userId,
        email: normalizedEmail,
        name: name.trim(),
        passwordHash: data.passwordHash,
        passwordSalt: data.passwordSalt,
        profile,
      };
      await dbClient.saveAccount(record);
      await dbClient.logActivity({
        userId: data.userId,
        studio: "Account",
        action: "Created StyleSense profile",
        detail: `Welcome, ${name.trim()}`,
      });
      window.localStorage.setItem(ACTIVE_USER_KEY, data.userId);
      await loadUserWorkspace(data.userId);
    },
    [loadUserWorkspace]
  );

  const login = useCallback(
    async ({ email, password }: { email: string; password: string }) => {
      const normalizedEmail = email.trim().toLowerCase();
      const account = await dbClient.findAccountByEmail(normalizedEmail);
      if (!account) {
        throw new Error("No account found for that email on this device. Please register first.");
      }

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: account.id,
          email: account.email,
          name: account.name,
          password,
          passwordHash: account.passwordHash,
          passwordSalt: account.passwordSalt,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Invalid credentials.");
      }

      window.localStorage.setItem(ACTIVE_USER_KEY, account.id);
      await dbClient.logActivity({
        userId: account.id,
        studio: "Account",
        action: "Signed in",
        detail: account.email,
      });
      await loadUserWorkspace(account.id);
    },
    [loadUserWorkspace]
  );

  const logout = useCallback(async () => {
    await fetch("/api/auth/session", { method: "POST" });
    window.localStorage.removeItem(ACTIVE_USER_KEY);
    setUser(null);
    setPhotos([]);
    setSavedLooks([]);
    setSkincareRecords([]);
    setActivities([]);
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      if (!user) throw new Error("Please sign in to update your profile.");
      const updated: UserProfile = {
        ...user,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      await dbClient.updateProfile(user.id, updated);
      await dbClient.logActivity({
        userId: user.id,
        studio: "Profile",
        action: "Updated preferences",
        detail: "Saved personal styling preferences",
      });
      setUser(updated);
      const a = await dbClient.listActivities(user.id);
      setActivities(a);
    },
    [user]
  );

  const addPhoto = useCallback(
    async (photo: Omit<UploadedPhoto, "id" | "userId" | "createdAt">) => {
      if (!user) throw new Error("Please sign in to store photographs.");
      const entry: UploadedPhoto = {
        ...photo,
        id: crypto.randomUUID(),
        userId: user.id,
        createdAt: new Date().toISOString(),
      };
      await dbClient.savePhoto(entry);
      setPhotos((prev) => [entry, ...prev]);
      return entry;
    },
    [user]
  );

  const removePhoto = useCallback(async (id: string) => {
    await dbClient.deletePhoto(id);
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const saveLook = useCallback(
    async (look: Omit<SavedLookItem, "id" | "userId" | "createdAt">) => {
      if (!user) throw new Error("Please sign in to save looks.");
      const entry: SavedLookItem = {
        ...look,
        id: crypto.randomUUID(),
        userId: user.id,
        createdAt: new Date().toISOString(),
      };
      await dbClient.saveLook(entry);
      await dbClient.logActivity({
        userId: user.id,
        studio: look.category,
        action: "Saved look",
        detail: look.title,
      });
      setSavedLooks((prev) => [entry, ...prev]);
      const a = await dbClient.listActivities(user.id);
      setActivities(a);
      return entry;
    },
    [user]
  );

  const removeLook = useCallback(async (id: string) => {
    await dbClient.deleteSavedLook(id);
    setSavedLooks((prev) => prev.filter((l) => l.id !== id));
  }, []);

  const addSkincareRecord = useCallback(
    async (rec: Omit<SkincareAnalysisRecord, "id" | "userId" | "createdAt">) => {
      if (!user) throw new Error("Please sign in to save skincare records.");
      const entry: SkincareAnalysisRecord = {
        ...rec,
        id: crypto.randomUUID(),
        userId: user.id,
        createdAt: new Date().toISOString(),
      };
      await dbClient.saveSkincareRecord(entry);
      await dbClient.logActivity({
        userId: user.id,
        studio: "Skincare Studio",
        action: "Recorded skincare analysis",
        detail: entry.concerns.slice(0, 3).join(", ") || "Routine check-in",
      });
      setSkincareRecords((prev) => [entry, ...prev]);
      const a = await dbClient.listActivities(user.id);
      setActivities(a);
      return entry;
    },
    [user]
  );

  const removeSkincareRecord = useCallback(async (id: string) => {
    await dbClient.deleteSkincareRecord(id);
    setSkincareRecords((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const recordActivity = useCallback(
    async (studio: string, action: string, detail: string) => {
      if (!user) return;
      await dbClient.logActivity({ userId: user.id, studio, action, detail });
      const a = await dbClient.listActivities(user.id);
      setActivities(a);
    },
    [user]
  );

  const getAiHeaders = useCallback(() => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (user?.customGeminiKey?.trim()) {
      headers["x-gemini-key"] = user.customGeminiKey.trim();
    }
    if (user?.customHfToken?.trim()) {
      headers["x-hf-token"] = user.customHfToken.trim();
    }
    return headers;
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        photos,
        savedLooks,
        skincareRecords,
        activities,
        register,
        login,
        logout,
        updateProfile,
        addPhoto,
        removePhoto,
        saveLook,
        removeLook,
        addSkincareRecord,
        removeSkincareRecord,
        recordActivity,
        getAiHeaders,
        refreshWorkspace,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
