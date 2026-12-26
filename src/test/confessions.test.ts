import { describe, expect, it } from "vitest";
import {
  bothFinished,
  targetText,
  canGuessConfession,
  buildReveal,
  canUseConfession,
  isGuessCorrect,
  playerFinished,
  usableConfessions,
  visibleTo,
  MAX_CALLBACKS_PER_MATCH,
  QUESTIONS_PER_PLAYER,
  type ConfessionRow,
} from "../../supabase/functions/couples-game/confessions";

let nextId = 0;
const row = (overrides: Partial<ConfessionRow> = {}): ConfessionRow => ({
  id: ` confession-${++nextId}`.trim(),
  author_player_id: 1,
  about_player_id: 2,
  question_text: "شنو كتعرف عليه؟",
  answer_text: "كيدير راسو ما كاين",
  status: "answered",
  ...overrides,
});

const pendingPair = (player: 1 | 2): ConfessionRow[] => Array.from({ length: QUESTIONS_PER_PLAYER }, () =>
  row({ author_player_id: player, about_player_id: player === 1 ? 2 : 1, status: "pending", answer_text: null }),
);

describe("Confessions gate", () => {
  it("does not start round 1 until both players answered or skipped both questions", () => {
    const rows = [...pendingPair(1), ...pendingPair(2)];
    expect(bothFinished(rows)).toBe(false);
    for (const mine of rows.filter((r) => r.author_player_id === 1)) mine.status = "answered";
    expect(playerFinished(rows, 1)).toBe(true);
    expect(bothFinished(rows)).toBe(false);
    rows.filter((r) => r.author_player_id === 2)[0].status = "skipped";
    expect(bothFinished(rows)).toBe(false);
    rows.filter((r) => r.author_player_id === 2)[1].status = "answered";
    expect(bothFinished(rows)).toBe(true);
  });

  it("shows a player only their own answers before the reveal", () => {
    const rows = [
      row({ id: "mine-1", answer_text: "my secret" }),
      row({ id: "mine-2", answer_text: "my other secret" }),
      row({ id: "partner", author_player_id: 2, about_player_id: 1, answer_text: "partner secret" }),
    ];
    expect(visibleTo(rows, 1).map((r) => r.id)).toEqual(["mine-1", "mine-2"]);
    expect(JSON.stringify(visibleTo(rows, 1))).not.toContain("partner secret");
  });
});

describe("Confession callbacks", () => {
  it("asks Mohammed about Salma, never about himself, even when AI swaps the names", () => {
    expect(targetText("شنو كيخبي {partner}؟", "سلمى", ["محمد", "سلمى"])).toBe("شنو كيخبي سلمى؟");
    expect(targetText("شنو كيخبي محمد؟", "سلمى", ["محمد", "سلمى"])).toBeNull();
    expect(targetText("شنو قال محمد على {partner}؟", "سلمى", ["محمد", "سلمى"])).toBeNull();
  });

  it("lets only the exposed player guess a used confession once", () => {
    const exposed = row({ about_player_id: 2, used_in_round: 2 });
    expect(canGuessConfession(exposed, 1)).toBe(false);
    expect(canGuessConfession(exposed, 2)).toBe(true);
    expect(canGuessConfession({ ...exposed, guess: "friend" }, 2)).toBe(false);
    expect(canGuessConfession(row(), 2)).toBe(false);
  });

  it("keeps a real callback aimed at its stored target rather than AI's guessed number", () => {
    expect(targetText("واحد قال بلي {target} كيتعطل", "محمد", ["محمد", "سلمى"], "{target}")).toBe("واحد قال بلي محمد كيتعطل");
    expect(targetText("سلمى كتعطل {target}", "محمد", ["محمد", "سلمى"], "{target}")).toBeNull();
  });
  it("allows at most one callback in a round and three in a match", () => {
    const rows = [row({ used_in_round: 2 })];
    expect(canUseConfession(rows, 2)).toBe(false);
    expect(canUseConfession(rows, 3)).toBe(true);
    rows.push(row({ used_in_round: 3 }), row({ used_in_round: 4 }));
    expect(rows).toHaveLength(MAX_CALLBACKS_PER_MATCH);
    expect(canUseConfession(rows, 5)).toBe(false);
  });

  it("never spends a confession callback in round 1", () => {
    expect(canUseConfession([row()], 1)).toBe(false);
  });

  it("passes every answered confession to the AI without topic filtering", () => {
    const sensitive = row({ answer_text: "موت، مرض، جنس، دين — أي كلام اللاعب كتبو" });
    const skipped = row({ status: "skipped", answer_text: null });
    const used = row({ used_in_round: 2 });
    expect(usableConfessions([sensitive, skipped, used]).map((r) => r.id)).toEqual([sensitive.id]);
  });

  it("scores friend for a real confession and fake for an invented one", () => {
    expect(isGuessCorrect(row({ is_fake: false }), "friend")).toBe(true);
    expect(isGuessCorrect(row({ is_fake: true }), "fake")).toBe(true);
    expect(isGuessCorrect(row({ is_fake: false }), "fake")).toBe(false);
  });
});

describe("Final confession reveal", () => {
  it("reveals used confessions, real authors, fakes and guess outcomes", () => {
    const reveal = buildReveal([
      row({ id: "real", used_in_round: 2, callback_text: "real leak", guess: "friend", guess_correct: true }),
      row({ id: "fake", author_player_id: 0, about_player_id: 1, is_fake: true, used_in_round: 4, callback_text: "invented leak", guess: "friend", guess_correct: false }),
      row({ id: "unused" }),
    ], { 1: "محمد", 2: "ياسين" });
    expect(reveal).toHaveLength(2);
    expect(reveal[0]).toMatchObject({ text: "real leak", author: "محمد", fake: false, guess_correct: true });
    expect(reveal[1]).toMatchObject({ text: "invented leak", author: "fhamateur", fake: true, guess_correct: false });
  });
});
