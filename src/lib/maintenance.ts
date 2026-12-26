import { supabase } from "@/integrations/supabase/client";

export type AIProviderMode = "auto" | "gemini" | "lovable";
export type MaintenanceStatus = { active: boolean; manual: boolean; automatic: boolean; aiMode?: AIProviderMode; updatedAt?: string | null; cleaned?: number; ping?: { provider: string; ok: boolean; status: number; ms: number }[] };
export const maintenanceQueryKey = ["maintenance-status"];
export async function maintenanceRequest(body: { action: "status" } | { action: "unlock"; pin: string } | { action: "set"; pin: string; enabled: boolean } | { action: "cleanup" | "ping"; pin: string } | { action: "ai_mode"; pin: string; mode: AIProviderMode }): Promise<MaintenanceStatus> {
  const { data, error } = await supabase.functions.invoke("maintenance-control", { body });
  if (error) {
    const status = error.context instanceof Response ? error.context.status : 0;
    throw new Error(status === 401 ? "الكود ماشي صحيح" : status === 429 ? "محاولات بزاف، تسنى 15 دقيقة" : "ما قدرناش نتاصلو، عاود جرب");
  }
  if (!data || typeof data.active !== "boolean") throw new Error("ما قدرناش نتاصلو، عاود جرب");
  return data;
}
export class MaintenanceRequiredError extends Error {}
export function notifyMaintenance() {
  window.dispatchEvent(new Event("maintenance-required"));
}