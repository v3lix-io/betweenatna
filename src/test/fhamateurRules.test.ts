import { describe, it, expect } from "vitest";
import { stripRoundMentions, scrubRoundMentions, roundBeat } from "../../supabase/functions/couples-game/rounds";
import { trapRoundFor, trapDeployRound } from "@/lib/trapSchedule";

const codes = Array.from({ length: 300 }, (_, i) => (i * 7919 + 100000).toString(36).toUpperCase().padStart(6, "A").slice(0, 6));

describe("Fhamateur never says round numbers", () => {
  it("replaces Darija round mentions with natural words", () => {
    expect(stripRoundMentions("فالجولة 2 كنتي كتقول ماكتغارش")).toBe("قبيلة كنتي كتقول ماكتغارش");
    expect(stripRoundMentions("بحال فالراوند 3 منين قلتي")).toBe("بحال قبيلة منين قلتي");
  });
  it("replaces English round mentions", () => {
    expect(stripRoundMentions("In round 4 you said the opposite")).toBe("earlier you said the opposite");
  });
  it("keeps numeric round fields for internal tracking", () => {
    const out = scrubRoundMentions({ callbacks: [{ round: 3, text: "فالجولة 3 قلتي..." }] });
    expect(out.callbacks[0].round).toBe(3);
    expect(out.callbacks[0].text).toBe("قبيلة قلتي...");
  });
  it("does not touch player answers stored in the result", () => {
    const out = scrubRoundMentions({ highlights: [{ round: 2, answer: "الجولة 2 كانت صعيبة" }] });
    expect(out.highlights[0].answer).toBe("الجولة 2 كانت صعيبة");
  });
});

describe("Quick Match is a full 5-beat arc", () => {
  it("each of the 5 rounds has its own stage, ending on the final face-off", () => {
    expect([1, 2, 3, 4, 5].map((r) => roundBeat(r, 5).stage)).toEqual(["discovery", "warmup", "heat", "peak", "final"]);
  });
  it("only round 1 is relationship discovery in Quick Match", () => {
    expect([1, 2, 3, 4, 5].map((r) => roundBeat(r, 5).discovery)).toEqual([true, false, false, false, false]);
  });
  it("Full Match keeps discovery for rounds 1-3 and ends on round 10", () => {
    expect(roundBeat(3, 10).discovery).toBe(true);
    expect(roundBeat(4, 10).discovery).toBe(false);
    expect(roundBeat(10, 10).stage).toBe("final");
  });
});

describe("Secret Trap scheduling", () => {
  it("Quick Match: triggers only in rounds 2-3 and deploys before the match ends", () => {
    for (const c of codes) for (const p of [1, 2] as const) {
      const t = trapRoundFor(c, p, 5);
      expect([2, 3]).toContain(t);
      expect(trapDeployRound(t)).toBeLessThanOrEqual(4);
    }
  });
  it("Full Match: triggers only in rounds 3-7, deploys by round 8", () => {
    for (const c of codes) for (const p of [1, 2] as const) {
      const t = trapRoundFor(c, p, 10);
      expect(t).toBeGreaterThanOrEqual(3);
      expect(t).toBeLessThanOrEqual(7);
      expect(trapDeployRound(t)).toBeLessThanOrEqual(8);
    }
  });
  it("the two players never get the same trap round", () => {
    for (const c of codes) for (const n of [5, 10]) expect(trapRoundFor(c, 1, n)).not.toBe(trapRoundFor(c, 2, n));
  });
});
