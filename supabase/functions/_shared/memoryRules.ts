export type StoredFact = {
  player_id: string | null;
  category: "claim" | "confession" | "result" | "running_joke";
  content: { answer?: string; question?: string; text?: string; score?: number; winner_id?: string | null };
};

export function pairKey(a: string, b: string): string | null {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuid.test(a) || !uuid.test(b) || a.toLowerCase() === b.toLowerCase()) return null;
  return [a.toLowerCase(), b.toLowerCase()].sort().join("::");
}

/** Store original statements, never an AI-invented summary or a fake confession. */
export function compactFacts(
  answers: Array<{ player_number: number; round_number: number; answer: string }>,
  questions: string[],
  members: { 1: string; 2: string },
  confessions: Array<{ about_player_id: number; answer_text: string | null; question_text: string; status: string; is_fake?: boolean }>,
  score: number, winnerId: string | null,
): StoredFact[] {
  const facts: StoredFact[] = [];
  for (const player of [1, 2] as const) {
    const selected = answers.filter((a) => a.player_number === player && a.answer.trim())
      .sort((a, b) => b.answer.length - a.answer.length).slice(0, 3);
    for (const answer of selected) facts.push({ player_id: members[player], category: "claim", content: {
      question: (questions[answer.round_number - 1] || "").slice(0, 500), answer: answer.answer.slice(0, 500),
    } });
  }
  for (const confession of confessions.filter((c) => !c.is_fake && c.status === "answered" && c.answer_text?.trim()).slice(0, 2)) {
    const player = confession.about_player_id === 2 ? 2 : 1;
    facts.push({ player_id: members[player], category: "confession", content: {
      question: confession.question_text.slice(0, 300), text: (confession.answer_text || "").slice(0, 300),
    } });
  }
  facts.push({ player_id: winnerId, category: "result", content: { score, winner_id: winnerId } });
  return facts;
}

export function supportedQuote(fact: StoredFact, quote: unknown): boolean {
  if (typeof quote !== "string" || quote.trim().length < 4) return false;
  const original = fact.content.answer || fact.content.text || "";
  return original.includes(quote.trim());
}

export type CallbackFact = StoredFact & { id: string; match_id: string };
/** Resolve the evidence ourselves: model-supplied ownership is never trusted. */
export function verifyCallback(facts: CallbackFact[], candidate: unknown, members: Array<{ player_id: string; player_number: number }>, currentMatch: string) {
  if (!candidate || typeof candidate !== "object") return null;
  const c = candidate as { memoryId?: unknown; player?: unknown; matchId?: unknown; quote?: unknown; relevant?: unknown };
  const fact = facts.find(f => f.id === c.memoryId);
  const owner = members.find(m => m.player_id === fact?.player_id);
  if (c.relevant !== true || !fact || fact.category !== "claim" || !owner || owner.player_number !== c.player || fact.match_id !== c.matchId || fact.match_id === currentMatch || !supportedQuote(fact, c.quote)) return null;
  return { fact, player: owner.player_number, quote: String(c.quote).trim() };
}

export function notebookReceipt(name: string, quote: string, language: string) {
  return language === "en"
    ? `Last match, ${name} said: «${quote}». Fhamateur kept the receipt. ☕`
    : `فالماتش اللي فات، ${name} قال: «${quote}». الفهاماطور مخبّي الوصل. ☕`;
}