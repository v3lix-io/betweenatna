import { createClient } from "npm:@supabase/supabase-js@2";
import { maintenanceActive } from "./maintenanceRules.ts";
import type { AIProviderMode } from "./aiProviders.ts";

export function maintenanceClient() {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) throw new Error("Maintenance service unavailable");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function readMaintenance() {
  const { data, error } = await maintenanceClient().from("app_settings").select("manual_maintenance,ai_unavailable,ai_mode,updated_at").eq("key", "maintenance").maybeSingle();
  if (error) throw error;
  const aiMode: AIProviderMode = data?.ai_mode === "gemini" || data?.ai_mode === "lovable" ? data.ai_mode : "auto";
  return { active: maintenanceActive(data), manual: data?.manual_maintenance ?? false, automatic: data?.ai_unavailable ?? false, aiMode, updatedAt: data?.updated_at ?? null };
}

export async function markCreditOutage() {
  // Only write the AI flag: never overwrite the owner's manual setting.
  const { error } = await maintenanceClient().from("app_settings").upsert({ key: "maintenance", ai_unavailable: true, updated_at: new Date().toISOString() }, { onConflict: "key" });
  if (error) throw error;
}