// Persistent per-name profile cache: real Arabic name + AI-detected gender + user override.
// Lives in localStorage so it stays consistent across the whole session.

import { supabase } from "@/integrations/supabase/client";
import { guessGender, lookupKnownName } from "@/lib/nameUtils";

export type Gender = "male" | "female" | "unknown";

export interface PlayerProfile {
  arabic: string;
  gender: Gender;
  override?: "male" | "female";
}

const KEY = "betweenatna:profiles";

const norm = (n: string) => (n || "").trim().toLowerCase();

const loadAll = (): Record<string, PlayerProfile> => {
  try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { return {}; }
};
const saveAll = (m: Record<string, PlayerProfile>) => {
  try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* storage unavailable: ignore */ }
};

export const getProfile = (name: string): PlayerProfile | null => {
  if (!name) return null;
  return loadAll()[norm(name)] || null;
};

export const setProfile = (name: string, patch: Partial<PlayerProfile>) => {
  if (!name) return;
  const all = loadAll();
  const k = norm(name);
  all[k] = { arabic: "", gender: "unknown", ...all[k], ...patch };
  saveAll(all);
};

export const setGenderOverride = (name: string, g: "male" | "female") => {
  setProfile(name, { override: g });
};

export const getEffectiveGender = (name: string): Gender => {
  const p = getProfile(name);
  return p?.override || getDetectedGender(name);
};

export const getDetectedGender = (name: string): Gender => {
  const local = guessGender(name);
  if (local !== "unknown") return local;
  return getProfile(name)?.gender || "unknown";
};

export const getDisplayArabic = (name: string): string => {
  const p = getProfile(name);
  return lookupKnownName(name)?.arabic || p?.arabic || "";
};

// Resolve via Lovable AI (Arabic name + gender). Cached forever per name.
const inflight: Record<string, Promise<PlayerProfile | null>> = {};

export const resolvePlayerProfile = async (name: string): Promise<PlayerProfile | null> => {
  if (!name?.trim()) return null;
  const k = norm(name);
  const known = lookupKnownName(name);
  if (known) {
    setProfile(name, known);
    return getProfile(name);
  }
  const cached = getProfile(name);
  if (cached?.arabic && cached?.gender !== "unknown") return cached;
  if (inflight[k]) return inflight[k];

  inflight[k] = (async () => {
    try {
      const { data, error } = await supabase.functions.invoke("couples-game", {
        body: { action: "resolve_name", name },
      });
      if (error || !data || data.error) return getProfile(name);
      const arabic = typeof data.arabic === "string" ? data.arabic : "";
      const gender: Gender = data.gender === "male" || data.gender === "female" ? data.gender : "unknown";
      setProfile(name, { arabic, gender });
      return getProfile(name);
    } catch {
      return getProfile(name);
    } finally {
      delete inflight[k];
    }
  })();

  return inflight[k];
};
