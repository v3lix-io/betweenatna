// Pure helpers shared by the edge function and unit tests (no Deno APIs).

/** Removes explicit round numbers from Fhamateur's player-facing text, replacing them with natural Darija/English time words. */
export function stripRoundMentions(text: string): string {
  if (typeof text !== "string" || !text) return text;
  return text
    .replace(/(?:ف|في|فـ)\s*(?:ال)?(?:جولة|راوند|روند)\s*(?:رقم\s*)?[0-9٠-٩]+/g, "قبيلة")
    .replace(/(?:ال)?(?:جولة|راوند|روند)\s*(?:رقم\s*)?[0-9٠-٩]+/g, "قبيلة")
    .replace(/\b(?:in|during|back in)\s+round\s*#?\d+\b/gi, "earlier")
    .replace(/\bround\s*#?\d+\b/gi, "earlier")
    .replace(/[ \t]{2,}/g, " ");
}

const PLAYER_TEXT_KEYS = new Set([
  "Verdict", "observation", "coupleVerdict", "headline", "contradiction_alert", "text", "reason",
  "summary", "title", "advice", "troll_advice", "description", "most_memorable_moment", "dark_humor_interruption",
  "similarities", "differences", "contradictions", "red_flags_p1", "red_flags_p2", "roast", "verdict",
  "duo_identity", "biggest_l", "best_comeback", "most_roastable", "name", "desc",
]);

/** Walks an AI JSON result and strips round numbers from player-facing strings only (numeric `round` fields stay intact). */
export function scrubRoundMentions<T>(value: T, key = ""): T {
  if (typeof value === "string") return (PLAYER_TEXT_KEYS.has(key) ? stripRoundMentions(value) : value) as T;
  if (Array.isArray(value)) return value.map((v) => scrubRoundMentions(v, key)) as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) out[k] = scrubRoundMentions(v, k);
    return out as T;
  }
  return value;
}

/** Story beat for a round, so a 5-round Quick Match is a full arc, not a cut-down 10-round one. */
export function roundBeat(round: number, totalRounds: number): { stage: "discovery" | "warmup" | "heat" | "peak" | "final"; discovery: boolean } {
  const isFinal = round >= totalRounds;
  if (totalRounds === 5) {
    const stages = ["discovery", "warmup", "heat", "peak", "final"] as const;
    const stage = stages[Math.min(Math.max(round, 1), 5) - 1];
    return { stage, discovery: round === 1 };
  }
  if (isFinal) return { stage: "final", discovery: false };
  if (round <= 3) return { stage: round === 1 ? "discovery" : "warmup", discovery: true };
  if (round <= 6) return { stage: "heat", discovery: false };
  return { stage: "peak", discovery: false };
}
