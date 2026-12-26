import { createClient } from "npm:@supabase/supabase-js@2";
import { pairKey, compactFacts, verifyCallback, notebookReceipt } from "./memoryRules.ts";

export function memoryClient() {
  return createClient(Deno.env.get("SUPABASE_URL") || "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "");
}

export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return [...new Uint8Array(digest)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

export async function verifyMemoryCredential(credential: unknown) {
  if (!credential || typeof credential !== "object") return null;
  const c = credential as { playerId?: unknown; token?: unknown };
  if (typeof c.playerId !== "string" || !/^[0-9a-f-]{36}$/i.test(c.playerId) || typeof c.token !== "string" || !/^[0-9a-f]{64}$/.test(c.token)) return null;
  const db = memoryClient();
  const { data } = await db.from("memory_players").select("id,enabled,version").eq("id", c.playerId).eq("token_hash", await hashToken(c.token)).maybeSingle();
  return data;
}

export async function loadPairMemory(roomId: string, credential: unknown) {
  const caller = await verifyMemoryCredential(credential);
  if (!caller) return null;
  const db = memoryClient();
  const { data: members } = await db.from("room_memory_members").select("player_number,player_id,match_id").eq("room_id", roomId).order("player_number");
  if (!members || members.length !== 2 || !members.some((m) => m.player_id === caller.id)) return null;
  const a = members[0], b = members[1];
  const key = pairKey(a.player_id, b.player_id);
  if (!key || a.match_id !== b.match_id) return null;
  const { data: players } = await db.from("memory_players").select("id,enabled,version").in("id", [a.player_id, b.player_id]);
  if (!players || players.length !== 2 || players.some((p) => !p.enabled)) return null;
  const { data: room } = await db.from("game_rooms").select("phase,created_at,total_rounds,previous_questions,player1_name,player2_name").eq("id", roomId).maybeSingle();
  if (!room || room.phase === "abandoned" || Date.parse(room.created_at) < Date.now() - 86_400_000) return null;
  const [{ data: stats }, { data: memories }, { data: spent }] = await Promise.all([
    db.from("pair_stats").select("matches_count,last_score,last_winner_id").eq("pair_key", key).maybeSingle(),
    db.from("pair_memories").select("id,player_id,category,content,match_id").eq("pair_key", key).neq("match_id", a.match_id).order("created_at", { ascending: false }).limit(12),
    db.from("room_memory_callbacks").select("memory_id").eq("match_id", a.match_id),
  ]);
  const used = (spent || []).map((s) => s.memory_id);
  return { key, room, members, players, matchId: a.match_id, stats, spent: used,
    facts: used.length >= 2 ? [] : (memories || []).filter((m) => !used.includes(m.id)) };
}

export async function savePairMatch(roomId: string, memory: NonNullable<Awaited<ReturnType<typeof loadPairMemory>>>, result: Record<string, unknown>) {
  const db = memoryClient();
  const { data: answers, error } = await db.from("game_answers").select("player_number,round_number,answer").eq("room_id", roomId).order("round_number");
  if (error || !answers) return false;
  // An abandoned or incomplete match never increments the pair's completed match count.
  for (let round = 1; round <= memory.room.total_rounds; round++) {
    if (![1, 2].every((player) => answers.some((a) => a.round_number === round && a.player_number === player))) return false;
  }
  const { data: confessions } = await db.from("room_confessions").select("about_player_id,answer_text,question_text,status,is_fake").eq("room_id", roomId);
  const [a, b] = memory.members;
  const names = [memory.room.player1_name, memory.room.player2_name];
  const winner = names[0] !== names[1] ? memory.members.find((m) => names[m.player_number - 1] === result.winner)?.player_id || null : null;
  const score = typeof result.finalScore === "number" ? Math.max(0, Math.min(100, Math.round(result.finalScore))) : null;
  if (score === null) return false;
  const facts = compactFacts(answers, Array.isArray(memory.room.previous_questions) ? memory.room.previous_questions : [], { 1: a.player_id, 2: b.player_id }, confessions || [], score, winner);
  const { data, error: saveError } = await db.rpc("memory_save_match", {
    p_room: roomId, p_match: memory.matchId, p_a: a.player_id, p_b: b.player_id,
    p_version_a: memory.players.find((p) => p.id === a.player_id)?.version,
    p_version_b: memory.players.find((p) => p.id === b.player_id)?.version,
    p_score: score, p_winner: winner, p_facts: facts,
  });
  if (saveError) throw new Error("Could not save notebook");
  return data === true;
}

export async function claimNotebookCallback(roomId: string, memory: NonNullable<Awaited<ReturnType<typeof loadPairMemory>>>, candidate: unknown, language: string) {
  const evidence = verifyCallback(memory.facts, candidate, memory.members, memory.matchId);
  if (!evidence) return null;
  const [a, b] = memory.members;
  const { data, error } = await memoryClient().rpc("memory_claim_callback", {
    p_room: roomId, p_match: memory.matchId, p_memory: evidence.fact.id, p_a: a.player_id, p_b: b.player_id,
    p_va: memory.players.find(p => p.id === a.player_id)?.version,
    p_vb: memory.players.find(p => p.id === b.player_id)?.version,
  });
  if (error || data !== true) return null;
  const name = evidence.player === 1 ? memory.room.player1_name : memory.room.player2_name;
  return notebookReceipt(name || "?", evidence.quote, language);
}