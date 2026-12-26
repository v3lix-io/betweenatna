import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { maintenanceClient, readMaintenance } from "../_shared/maintenance.ts";
import { verifyPin } from "../_shared/maintenanceRules.ts";
import { configuredAIProviders, requestAIChat } from "../_shared/aiProviders.ts";
import { requestLovableChat } from "../_shared/lovableAI.ts";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("status") }).strict(),
  z.object({ action: z.literal("bribe"), pin: z.string().regex(/^\d{8}$/), roomId: z.string().uuid(), playerNumber: z.union([z.literal(1), z.literal(2)]) }).strict(),
  z.object({ action: z.literal("unlock"), pin: z.string().regex(/^\d{8}$/) }).strict(),
  z.object({ action: z.literal("set"), pin: z.string().regex(/^\d{8}$/), enabled: z.boolean() }).strict(),
  z.object({ action: z.literal("cleanup"), pin: z.string().regex(/^\d{8}$/) }).strict(),
  z.object({ action: z.literal("ping"), pin: z.string().regex(/^\d{8}$/) }).strict(),
  z.object({ action: z.literal("ai_mode"), pin: z.string().regex(/^\d{8}$/), mode: z.enum(["auto", "gemini", "lovable"]) }).strict(),
]);
const respond = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
});

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return respond({ error: "Method not allowed" }, 405);
  try {
    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return respond({ error: "Invalid request" }, 400);
    const body = parsed.data;
    if (body.action === "status") return respond(await readMaintenance());
    const client = maintenanceClient();
    const address = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(address));
    const identifier = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
    const { data: allowed, error: limitError } = await client.rpc("consume_maintenance_attempt", { identifier_input: identifier });
    if (limitError) throw limitError;
    if (!allowed) return respond({ error: "Too many attempts. Wait 15 minutes." }, 429);
    // A global bucket also bounds attempts if forwarded addresses are spoofed.
    const { data: globallyAllowed, error: globalError } = await client.rpc("consume_maintenance_attempt", { identifier_input: "control-global" });
    if (globalError) throw globalError;
    if (!globallyAllowed) return respond({ error: "Too many attempts. Wait 15 minutes." }, 429);
    const expected = Deno.env.get("MAINTENANCE_CONTROL_PIN") || "";
    if (!expected) return respond({ error: "Control unavailable" }, 503);
    if (!await verifyPin(body.pin, expected)) return respond({ error: "Invalid PIN" }, 401);
    if (body.action === "bribe") {
      const { data: room, error: roomError } = await client.from("game_rooms").select("phase,created_at,player1_name,player2_name").eq("id", body.roomId).maybeSingle();
      if (roomError) throw roomError;
      if (!room || !["waiting", "ready"].includes(room.phase) || Date.parse(room.created_at) < Date.now() - 86_400_000 || !(body.playerNumber === 1 ? room.player1_name : room.player2_name)) return respond({ error: "Room not in lobby" }, 409);
      const { error } = await client.from("room_cheats").upsert({ room_id: body.roomId, player_number: body.playerNumber });
      if (error) throw error;
      return respond({ ok: true });
    }
    if (body.action === "set") {
      const { error } = await client.from("app_settings").upsert({
        key: "maintenance", manual_maintenance: body.enabled,
        // Opening is an explicit owner recovery; future 402s close again.
        ai_unavailable: false, updated_at: new Date().toISOString(),
      });
      if (error) throw error;
    }
    if (body.action === "ai_mode") {
      const { error } = await client.from("app_settings").upsert({
        key: "maintenance", ai_mode: body.mode, updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      return respond(await readMaintenance());
    }
    if (body.action === "cleanup") {
      // Only rooms older than 24h; room data cascades. Pair notebook and profiles are untouched.
      const cutoff = new Date(Date.now() - 86_400_000).toISOString();
      const { count, error } = await client.from("game_rooms").delete({ count: "exact" }).lt("created_at", cutoff);
      if (error) throw error;
      await client.from("secret_tips").delete().lt("created_at", cutoff);
      return respond({ ...(await readMaintenance()), cleaned: count ?? 0 });
    }
    if (body.action === "ping") {
      const results = [];
      for (const provider of configuredAIProviders()) {
        const started = Date.now();
        const { response } = await requestAIChat({ providers: [provider], lovableImpl: requestLovableChat, maxTokens: 5, timeoutMs: 15_000, messages: [{ role: "user", content: "ping" }] });
        await response.text().catch(() => "");
        results.push({ provider: provider.name, ok: response.ok, status: response.status, ms: Date.now() - started });
      }
      return respond({ ...(await readMaintenance()), ping: results });
    }
    return respond(await readMaintenance());
  } catch {
    return respond({ error: "Maintenance service unavailable" }, 503);
  }
});