import { describe, expect, it } from "vitest";
import { AUTOPLAY_DELAY_MS, elapsedClock, lyricAt } from "@/lib/soundtrack";
import { activeLyricIndex, FHAMATOR_LYRICS } from "@/lib/maintenanceAudio/fhamatorLyrics";
describe("soundtrack timing", () => {
  it("attempts playback five seconds after entry", () => expect(AUTOPLAY_DELAY_MS).toBe(5000));
  it("switches uploaded cues at recording timestamps, including seeks and loop restart", () => {
    expect(FHAMATOR_LYRICS[activeLyricIndex(13.99)].time).toBe(9);
    expect(FHAMATOR_LYRICS[activeLyricIndex(14)].time).toBe(14);
    expect(FHAMATOR_LYRICS[activeLyricIndex(89)].time).toBe(89);
    expect(FHAMATOR_LYRICS[activeLyricIndex(0)].time).toBe(0);
  });
  it("uses audio time and leaves instrumental gaps empty", () => {
    expect(lyricAt(13)?.start).toBe(13);
    expect(lyricAt(18)).toBeUndefined();
    expect(lyricAt(22.5)?.start).toBe(22.5);
    expect(lyricAt(0)).toBeUndefined();
  });
  it("never invents an outage duration without a timestamp", () => expect(elapsedClock(undefined, Date.now())).toBe("—"));
  it("formats elapsed change time and clamps future dates", () => {
    expect(elapsedClock("2026-11-25T00:00:00Z", Date.parse("2026-11-25T01:02:03Z"))).toBe("01:02:03");
    expect(elapsedClock("2026-11-25T01:00:00Z", Date.parse("2026-11-25T00:00:00Z"))).toBe("00:00:00");
  });
});