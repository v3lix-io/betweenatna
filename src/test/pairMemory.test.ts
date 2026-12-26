import { beforeEach, describe, expect, it } from "vitest";
import { pairKey, compactFacts, supportedQuote, verifyCallback } from "../../supabase/functions/_shared/memoryRules";
import { getPlayerIdentity, rememberRoomIdentity, getRoomIdentity } from "../lib/playerIdentity";
const a = "11111111-1111-4111-8111-111111111111", b = "22222222-2222-4222-8222-222222222222";

describe("Persistent identity", () => {
  beforeEach(() => localStorage.clear());
  it("keeps the same identity on reload and uses different identities for shared-device players", () => {
    const first = getPlayerIdentity(1), second = getPlayerIdentity(2);
    expect(first?.playerId).toBeTruthy();
    expect(first).toEqual(getPlayerIdentity(1));
    expect(first?.playerId).not.toBe(second?.playerId);
  });
  it("preserves a person's identity when they change name or switch host position", () => {
    const first = getPlayerIdentity(1);
    if (!first) throw new Error("Identity missing");
    rememberRoomIdentity("room-a", 1, first);
    rememberRoomIdentity("room-b", 2, first);
    expect(getRoomIdentity("room-a", 1)).toEqual(getRoomIdentity("room-b", 2));
    expect(getRoomIdentity("room-a", 2)).toBeNull();
  });
  it("uses sorted IDs, not names, for exactly the same pair in either host order", () => {
    expect(pairKey(a, b)).toBe(`${a}::${b}`);
    expect(pairKey(b, a)).toBe(pairKey(a, b));
    expect(pairKey(a, a)).toBeNull();
    expect(pairKey("Mohammed", "Mohammed")).toBeNull();
  });
});

describe("Recorded facts only", () => {
  it("keeps a compact selection of original answers and never stores fake confessions", () => {
    const answers = Array.from({ length: 10 }, (_, i) => ({ player_number: 1, round_number: i + 1, answer: `original answer ${i}` }));
    const facts = compactFacts(answers, ["original question"], { 1: a, 2: b }, [
      { about_player_id: 2, answer_text: "real secret", question_text: "secret question", status: "answered", is_fake: false },
      { about_player_id: 1, answer_text: "invented secret", question_text: "", status: "answered", is_fake: true },
    ], 62, a);
    expect(facts.filter((f) => f.category === "claim")).toHaveLength(3);
    expect(facts.filter((f) => f.category === "confession")).toEqual([{ player_id: b, category: "confession", content: { question: "secret question", text: "real secret" } }]);
    expect(facts.at(-1)?.content).toEqual({ score: 62, winner_id: a });
  });
  it("rejects fabricated callback evidence", () => {
    const fact = { player_id: a, category: "claim" as const, content: { answer: "I always pay for coffee" } };
    expect(supportedQuote(fact, "always pay for coffee")).toBe(true);
    expect(supportedQuote(fact, "never pay for coffee")).toBe(false);
    expect(supportedQuote(fact, "")).toBe(false);
  });
  it("binds a callback to the correct player, source match, and this pair's retrieved evidence", () => {
    const fact = { id: "fact-a", match_id: "old-match", player_id: a, category: "claim" as const, content: { answer: "I always pay for coffee" } };
    const members = [{ player_id: a, player_number: 2 }, { player_id: b, player_number: 1 }];
    const cb = { relevant: true, memoryId: "fact-a", matchId: "old-match", player: 2, quote: "always pay for coffee" };
    expect(verifyCallback([fact], cb, members, "new-match")?.player).toBe(2);
    expect(verifyCallback([fact], { ...cb, player: 1 }, members, "new-match")).toBeNull();
    expect(verifyCallback([fact], { ...cb, matchId: "another-match" }, members, "new-match")).toBeNull();
    expect(verifyCallback([fact], { ...cb, quote: "never pay for coffee" }, members, "new-match")).toBeNull();
    expect(verifyCallback([], cb, members, "new-match")).toBeNull();
    expect(verifyCallback([fact], cb, members, "old-match")).toBeNull();
  });
});