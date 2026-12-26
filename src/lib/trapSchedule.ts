/**
 * Secret Trap (التبركيكة) scheduling.
 * Each player gets ONE trigger round per match, different from the partner's.
 * The tip is turned into the NEXT round's question, so the trigger must leave
 * at least one following round inside the match.
 * - 5 rounds: trigger 2–3 → deployed in round 3–4
 * - 10 rounds: trigger 3–7 → deployed in round 4–8
 */
export const trapRoundFor = (roomCode: string | undefined, playerNumber: 1 | 2, totalRounds: number): number => {
  if (!roomCode) return 0;
  let h = 0;
  for (const c of roomCode) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const quick = totalRounds === 5;
  const lo = quick ? 2 : 3, span = quick ? 2 : 5;
  const p1 = lo + (h % span);
  const p2 = lo + ((h % span) + 1 + ((h >> 3) % Math.max(1, span - 1))) % span;
  return playerNumber === 1 ? p1 : p2;
};

/** Round in which a tip collected at `triggerRound` is turned into the question. */
export const trapDeployRound = (triggerRound: number) => triggerRound + 1;
