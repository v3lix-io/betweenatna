import type { FinalResult, HighlightMoment, Callback, PersonalityBadge, ConfessionReveal } from "@/types/game";

type AnyAward = { name?: string; winner?: string; emoji?: string; __meta?: boolean; [k: string]: unknown };

export function unpackFinalResult(row: any): FinalResult {
  const rawAwards = (Array.isArray(row?.awards) ? row.awards : []) as AnyAward[];
  const meta = rawAwards.find(a => a && a.__meta === true) as any;
  const awards = rawAwards.filter(a => !(a && a.__meta === true)) as { name: string; winner: string; emoji: string }[];
  return {
    finalScore: row.final_score,
    title: row.title,
    summary: row.summary,
    awards,
    advice: row.advice,
    red_flags_p1: (Array.isArray(meta?.red_flags_p1) ? meta.red_flags_p1.filter(Boolean) : []),
    red_flags_p2: (Array.isArray(meta?.red_flags_p2) ? meta.red_flags_p2.filter(Boolean) : []),
    callbacks: (Array.isArray(meta?.callbacks) ? meta.callbacks.filter(Boolean) : []),
    highlights: (Array.isArray(meta?.highlights) ? meta.highlights.filter(Boolean) : []),
    personality_badges: (Array.isArray(meta?.personality_badges) ? meta.personality_badges.filter(Boolean) : []),
    relationship_analysis: typeof meta?.relationship_analysis === "string" ? meta.relationship_analysis : "",
    final_roast: typeof meta?.final_roast === "string" ? meta.final_roast : "",
    final_mystery: typeof meta?.final_mystery === "string" ? meta.final_mystery : "",
    winner: typeof meta?.winner === "string" ? meta.winner : "",
    loser: typeof meta?.loser === "string" ? meta.loser : "",
    winner_reason: typeof meta?.winner_reason === "string" ? meta.winner_reason : "",
    loser_type: typeof meta?.loser_type === "string" ? meta.loser_type : "",
    loser_reason: typeof meta?.loser_reason === "string" ? meta.loser_reason : "",
    court_sentence: typeof meta?.court_sentence === "string" ? meta.court_sentence : "",
    troll_advice: typeof meta?.troll_advice === "string" ? meta.troll_advice : "",
    confessions_reveal: (Array.isArray(meta?.confessions_reveal) ? meta.confessions_reveal.filter(Boolean) : []),
    biggest_leak: typeof meta?.biggest_leak === "string" ? meta.biggest_leak : "",
    dossier_cheapest: typeof meta?.dossier_cheapest === "string" ? meta.dossier_cheapest : "",
    dossier_biggest_lie: typeof meta?.dossier_biggest_lie === "string" ? meta.dossier_biggest_lie : "",
    dossier_verdict: typeof meta?.dossier_verdict === "string" ? meta.dossier_verdict : "",
  };
}
