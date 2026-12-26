import { assertEquals, assert } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { memoryClient, loadPairMemory, savePairMatch, claimNotebookCallback } from "../_shared/pairMemory.ts";

Deno.test("notebook: three matches, reverse order, names, isolation, opt-out, forgetting and evidence", async () => {
  const db = memoryClient();
  const makeIdentity = () => ({ playerId: crypto.randomUUID(), token: [...crypto.getRandomValues(new Uint8Array(32))].map(x => x.toString(16).padStart(2, "0")).join("") });
  const a = makeIdentity(), b = makeIdentity(), c = makeIdentity();
  const rooms: string[] = [];
  const request = async (fn: string, body: unknown) => {
    const response = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/${fn}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await response.json();
    assertEquals(response.status, 200, `request failed (${fn})`);
    return data;
  };
  const enter = async (host: typeof a, guest: typeof a, name1: string, name2: string) => {
    const code = crypto.randomUUID().replaceAll("-", "").slice(0, 6).toUpperCase();
    const created = await request("memory-room", { action: "create", credential: host, code, name: name1, rounds: 5, language: "en" });
    rooms.push(created.room.id);
    const joined = await request("memory-room", { action: "join", credential: guest, code, name: name2 });
    assertEquals(created.playerNumber, 1); assertEquals(joined.playerNumber, 2);
    assertEquals(joined.room.language, "en");
    return joined.room.id as string;
  };
  const finish = async (room: string, host: typeof a) => {
    const questions = Array.from({ length: 5 }, (_, i) => `Coffee question ${i + 1}`);
    const { error: roomError } = await db.from("game_rooms").update({ previous_questions: questions, current_round: 5, phase: "round-result" }).eq("id", room);
    assertEquals(roomError, null);
    const answers = questions.flatMap((_, i) => [1, 2].map(player => ({ room_id: room, round_number: i + 1, player_number: player, answer: player === 1 ? `I always pay for coffee ${i}` : `I bring snacks ${i}` })));
    const { error } = await db.from("game_answers").insert(answers);
    assertEquals(error, null);
    const memory = await loadPairMemory(room, host); assert(memory);
    assertEquals(await savePairMatch(room, memory, { finalScore: 62, winner: "Mohammed" }), true);
    assertEquals(await savePairMatch(room, memory, { finalScore: 90, winner: "Mohammed" }), false);
    await db.from("game_rooms").update({ phase: "final" }).eq("id", room);
  };
  try {
    const room = await enter(a, b, "Mohammed", "Mohammed");
    const first = await loadPairMemory(room, a); assert(first);
    assertEquals(first.members[0].player_id, a.playerId); assertEquals(first.members[1].player_id, b.playerId);
    assertEquals(await loadPairMemory(room, c), null);
    assertEquals(await loadPairMemory(room, { playerId: a.playerId, token: c.token }), null);
    // Incomplete matches cannot be saved.
    assertEquals(await savePairMatch(room, first, { finalScore: 62 }), false);
    await finish(room, a);
    await request("couples-game", { action: "reset_room", roomId: room, memoryCredential: a });
    const second = await loadPairMemory(room, a); assert(second);
    assert(second.matchId !== first.matchId); assertEquals(second.stats?.matches_count, 1);
    await finish(room, a);
    const reverse = await enter(b, a, "New name", "Mohammed");
    const third = await loadPairMemory(reverse, b); assert(third);
    assertEquals(third.key, first.key); assertEquals(third.stats?.matches_count, 2);
    assertEquals(third.members[0].player_id, b.playerId);
    const fact = third.facts.find(f => f.category === "claim"); assert(fact);
    const player = third.members.find(m => m.player_id === fact.player_id)?.player_number;
    const evidence = { relevant: true, memoryId: fact.id, matchId: fact.match_id, player, quote: fact.content.answer };
    assertEquals(await claimNotebookCallback(reverse, third, { ...evidence, quote: "I never pay for coffee" }, "en"), null);
    assertEquals(await claimNotebookCallback(reverse, third, { ...evidence, player: player === 1 ? 2 : 1 }, "en"), null);
    const receipt = await claimNotebookCallback(reverse, third, evidence, "en"); assert(receipt?.includes(fact.content.answer));
    assertEquals(await claimNotebookCallback(reverse, third, evidence, "en"), null);
    await finish(reverse, b);
    assertEquals((await loadPairMemory(reverse, b))?.stats?.matches_count, 3);
    const unrelated = await enter(a, c, "Mohammed", "Third player");
    const other = await loadPairMemory(unrelated, c); assert(other);
    assertEquals(other.stats, null); assertEquals(other.facts.length, 0);
    assertEquals(await claimNotebookCallback(unrelated, other, evidence, "en"), null);
    await finish(unrelated, a);
    await request("memory-room", { action: "settings", credential: b, enabled: false });
    assertEquals(await loadPairMemory(reverse, a), null);
    assertEquals(await savePairMatch(reverse, third, { finalScore: 77 }), false);
    await request("memory-room", { action: "settings", credential: b, enabled: true });
    assert((await loadPairMemory(reverse, a))?.stats?.matches_count === 3);
    await request("memory-room", { action: "settings", credential: b, enabled: false, forget: true });
    const { data: keptRoom } = await db.from("game_rooms").select("id").eq("id", reverse).single(); assert(keptRoom);
    const { count } = await db.from("pair_memories").select("id", { count: "exact", head: true }).eq("pair_key", third.key); assertEquals(count, 0);
    assertEquals((await loadPairMemory(unrelated, a))?.stats?.matches_count, 1);
    assertEquals(await claimNotebookCallback(reverse, third, evidence, "en"), null);
  } finally {
    for (const id of rooms) await db.from("game_rooms").delete().eq("id", id);
    await db.from("pair_stats").delete().in("player_a_id", [a.playerId, b.playerId, c.playerId]);
    await db.from("pair_stats").delete().in("player_b_id", [a.playerId, b.playerId, c.playerId]);
    await db.from("memory_players").delete().in("id", [a.playerId, b.playerId, c.playerId]);
  }
});