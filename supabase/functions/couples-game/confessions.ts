// Pure Confessions rules (no I/O) so vitest can cover them.
export type ConfessionRow = {
  id: string;
  author_player_id: number;
  about_player_id: number;
  question_text: string;
  answer_text: string | null;
  status: string; // pending | answered | skipped
  is_fake?: boolean;
  used_in_round?: number | null;
  callback_text?: string | null;
  guess?: string | null;
  guess_correct?: boolean | null;
  revealed?: boolean;
};

export const QUESTIONS_PER_PLAYER = 2;
export const MAX_CALLBACKS_PER_MATCH = 3;

/** AI writes a name-free template; the server alone inserts the target's name. */
export function targetText(template: unknown, targetName: string, playerNames: string[], marker = "{partner}"): string | null {
  if (typeof template !== "string" || !template.includes(marker)) return null;
  const body = template.split(marker).join("");
  // Any literal player name makes the template ambiguous: use the fallback instead.
  const tokens: string[] = body.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  if (playerNames.some((name) => name.trim() && tokens.includes(name.trim().toLowerCase()))) return null;
  return template.split(marker).join(targetName).trim().slice(0, 300);
}

export function canGuessConfession(row: ConfessionRow, player: number): boolean {
  return row.about_player_id === player && row.used_in_round != null && !row.guess;
}

/** A player is done once every one of their questions is answered or skipped. */
export function playerFinished(rows: ConfessionRow[], player: number): boolean {
  const mine = rows.filter((r) => !r.is_fake && r.author_player_id === player);
  return mine.length >= QUESTIONS_PER_PLAYER && mine.every((r) => r.status !== "pending");
}

/** Round 1 may start only when BOTH players finished their confessions. */
export function bothFinished(rows: ConfessionRow[]): boolean {
  return playerFinished(rows, 1) && playerFinished(rows, 2);
}

/** What a player may see before the reveal: their own rows only, never the partner's text. */
export function visibleTo(rows: ConfessionRow[], player: number) {
  return rows
    .filter((r) => !r.is_fake && r.author_player_id === player)
    .map((r) => ({ id: r.id, question: r.question_text, answer: r.answer_text, status: r.status }));
}

/** Max 1 confession callback per round, max 3 per match, never in round 1. */
export function canUseConfession(rows: ConfessionRow[], round: number): boolean {
  if (round <= 1) return false;
  const used = rows.filter((r) => r.used_in_round != null);
  if (used.some((r) => r.used_in_round === round)) return false;
  return used.length < MAX_CALLBACKS_PER_MATCH;
}

/** Every answered confession is available to the AI; only injection patterns are sanitized at input. */
export function usableConfessions(rows: ConfessionRow[]): ConfessionRow[] {
  return rows.filter((r) => !r.is_fake && r.status === "answered" && r.used_in_round == null && (r.answer_text || "").trim().length > 0);
}

/** Final verdict reveal: every confession used in a round, with its true author (or Fhamateur's invention). */
export function buildReveal(rows: ConfessionRow[], names: { 1: string; 2: string }) {
  return rows
    .filter((r) => r.used_in_round != null)
    .sort((a, b) => (a.used_in_round || 0) - (b.used_in_round || 0))
    .map((r) => ({
      text: r.callback_text || r.answer_text || "",
      about: names[r.about_player_id as 1 | 2] || "",
      author: r.is_fake ? "fhamateur" : names[r.author_player_id as 1 | 2] || "",
      fake: !!r.is_fake,
      guess: r.guess || null,
      guess_correct: r.guess_correct ?? null,
    }));
}

/** The guess is correct when "friend" matches a real confession and "fake" matches an invented one. */
export function isGuessCorrect(row: Pick<ConfessionRow, "is_fake">, guess: "friend" | "fake"): boolean {
  return row.is_fake ? guess === "fake" : guess === "friend";
}
