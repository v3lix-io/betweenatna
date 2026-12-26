import { describe, it, expect, vi } from "vitest";
import { replyWithinLease, applyBashaAppeal, appealContext, bashaPolicy, angerLevel, canObject, isObjectionExpired, type ObjectionRow } from "../../supabase/functions/couples-game/objection";

const row = (p: number, status: "writing" | "done", agoMs = 0, round = 2, id = `${p}-${round}`): ObjectionRow => ({
  id, player_number: p, round_number: round, status, objection_text: null, reply_text: null,
  created_at: new Date(Date.now() - agoMs).toISOString(),
});

describe("قلّب 6-9 objection rules", () => {
  it("each player gets one objection per round, in every round", () => {
    expect(canObject([], 1, 2)).toBe(true);
    expect(canObject([row(1, "done")], 1, 2)).toBe(false);
    expect(canObject([row(1, "done")], 2, 2)).toBe(true);
    expect(canObject([row(1, "done")], 1, 3)).toBe(true);
  });
  it("only one live objection at a time", () => {
    expect(canObject([row(1, "writing")], 2, 2)).toBe(false);
  });
  it("an objection is not cut off early, only after the 60s safety limit plus grace", () => {
    expect(isObjectionExpired(row(1, "writing", 20_000))).toBe(false);
    expect(isObjectionExpired(row(1, "writing", 70_000))).toBe(true);
    expect(canObject([row(1, "writing", 70_000)], 2, 2)).toBe(true);
  });
  it("Fhamateur gets angrier with each earlier appeal by the same player", () => {
    const rows = [row(1, "done", 0, 1), row(1, "done", 0, 2), row(2, "done", 0, 2), row(1, "writing", 0, 3)];
    expect(angerLevel(rows, 1, "1-3")).toBe(2);
    expect(angerLevel(rows, 2)).toBe(1);
  });
});

describe("evidence-aware appeals and owner favoritism", () => {
  it("keeps the other player locked while the AI is preparing a reply", () => {
    const processing = { ...row(1, "writing", 70_000), processing_at: new Date().toISOString() };
    expect(canObject([processing], 2, 2)).toBe(false);
    expect(canObject([{ ...processing, status: "done" }], 2, 2)).toBe(true);
  });
  it("a crashed reply releases its silent lock", () => {
    expect(canObject([{ ...row(1, "writing", 120_000), processing_at: new Date(Date.now()-46_000).toISOString() }], 2, 2)).toBe(true);
  });
  it("only includes completed appeals from this round, preserving both authors", () => {
    const a = { ...row(1,"done"), objection_text: "I explained why", reply_text: "Point taken" };
    const b = { ...row(2,"done"), objection_text: "I disagree", reply_text: "Be specific" };
    expect(JSON.parse(appealContext([row(1,"done",0,1), a, b, row(2,"writing")], 2, ["Mohammed","Imane"]))).toEqual([
      { player: 1, name: "Mohammed", defense: "I explained why", reply: "Point taken" },
      { player: 2, name: "Imane", defense: "I disagree", reply: "Be specific" },
    ]);
  });
  it("does not enable favoritism from a name or an invalid slot", () => {
    expect(bashaPolicy(null,["Mohammed","Imane"])).toBe("");
    expect(bashaPolicy(3,["Mohammed","Imane"])).toBe("");
    expect(bashaPolicy(2,["Imane","Mohammed"])).toContain('Favor player 2, named "Mohammed"');
  });
});

describe("bounded replies and full Basha favoritism", () => {
  it("times out a stuck provider before the 45-second processing lease", async () => {
    vi.useFakeTimers();
    try {
      const result = replyWithinLease(() => new Promise(() => {}), new Date().toISOString());
      await vi.advanceTimersByTimeAsync(30_000);
      expect(await result).toBe("");
    } finally { vi.useRealTimers(); }
  });
  it("keeps a completed reply", async () => {
    expect(await replyWithinLease(async () => "specific defense", new Date().toISOString())).toBe("specific defense");
  });
  it("backs the favored player and rejects the partner, retaining the actual reply", () => {
    expect(applyBashaAppeal("دفاع محدد",1,1,["Mohammed","Imane"],true)).toContain("الاحتجاج ديالك مقبول");
    expect(applyBashaAppeal("دفاع محدد",1,2,["Mohammed","Imane"],true)).toBe("احتجاج مرفوض، الباشا مع Mohammed 😏 دفاع محدد");
    expect(applyBashaAppeal("neutral",null,1,["Mohammed","Imane"],false)).toBe("neutral");
  });
});
