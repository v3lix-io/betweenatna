import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { hashToken, memoryClient, verifyMemoryCredential, loadPairMemory } from "../_shared/pairMemory.ts";

const schema = z.object({
  action: z.enum(["create", "join", "status", "settings"]),
  credential: z.object({ playerId: z.string().uuid(), token: z.string().regex(/^[0-9a-f]{64}$/) }),
  name: z.string().trim().min(1).max(50).optional(), code: z.string().regex(/^[A-Z0-9]{6}$/).optional(),
  roomId: z.string().uuid().optional(), relationship: z.string().max(20).optional(),
  rounds: z.union([z.literal(5), z.literal(10)]).optional(), enabled: z.boolean().optional(), forget: z.boolean().optional(),
  language: z.enum(["ar", "en"]).optional(),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) return json({ error: "Invalid request" }, 400);
    const b = parsed.data, db = memoryClient();
    if (b.action === "create" || b.action === "join") {
      if (!b.name || !b.code) return json({ error: "Name and room code required" }, 400);
      if (b.action === "join") {
        const { data: room } = await db.from("game_rooms").select("id").eq("room_code", b.code).maybeSingle();
        if (room) {
          const { count, error } = await db.from("room_memory_members").select("room_id", { count: "exact", head: true }).eq("room_id", room.id);
          if (!error && count === 0) return json({ legacy: true });
        }
      }
      const { data, error } = await db.rpc("memory_enter_room", { p_id: b.credential.playerId,
        p_hash: await hashToken(b.credential.token), p_name: b.name, p_code: b.code,
        p_create: b.action === "create", p_relationship: b.relationship || "discovery", p_rounds: b.rounds || 10 });
      if (error) return json({ error: "Could not enter room" }, 409);
      if (b.action === "create" && data?.room?.id) {
        const { data: updated } = await db.from("game_rooms").update({ language: b.language || "ar" }).eq("id", data.room.id).select().single();
        if (updated) data.room = updated;
      }
      return json(data);
    }
    const caller = await verifyMemoryCredential(b.credential);
    if (!caller) return json({ error: "Invalid credential" }, 403);
    if (b.action === "settings") {
      if (typeof b.enabled !== "boolean") return json({ error: "Setting required" }, 400);
      const { data, error } = await db.rpc("memory_set_enabled", { p_id: caller.id,
        p_hash: await hashToken(b.credential.token), p_enabled: b.forget ? false : b.enabled, p_forget: b.forget === true });
      if (error || !data) return json({ error: "Could not change notebook" }, 500);
      return json({ ok: true, enabled: b.forget ? false : b.enabled });
    }
    const memory = b.roomId ? await loadPairMemory(b.roomId, b.credential) : null;
    return json({ enabled: caller.enabled,
      matchesCount: memory?.stats?.matches_count || 0, available: !!memory });
  } catch {
    return json({ error: "Notebook temporarily unavailable" }, 500);
  }
});