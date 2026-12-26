export interface PlayerScores {
  Drama: number;
  Creativity: number;
  Romance: number;
  Mischief: number;
  SharedBrain: number;
  Verdict: string;
  observation?: string;
  roast_intensity?: number;
  joint_headline?: string;
  comparison?: { similarities?: string[]; differences?: string[]; contradictions?: string[] } | null;
  confession_callback?: ConfessionCallback;
}

export interface ConfessionCallback {
  id: string;
  text: string;
  about: 1 | 2;
}

export interface ConfessionReveal {
  text: string;
  about: string;
  author: string;
  fake: boolean;
  guess: "friend" | "fake" | null;
  guess_correct: boolean | null;
}

export interface RoundResult {
  question: string;
  player1Answer: string;
  player2Answer: string;
  player1Scores: PlayerScores;
  player2Scores: PlayerScores;
  coupleVerdict: string;
  compatibilityScore: number;
  questionType?: string;
  difficultyLabel?: string;
}

export type QuestionType = "mirror" | "hotseat" | "timebomb" | "liedetector" | "dilemma" | "prediction" | "callback" | "contradiction" | "ego" | "hypocrisy" | "trust" | "reverse" | "truth" | "secret" | "conflict" | "default";

export const QUESTION_TYPE_META: Record<QuestionType, { emoji: string; ar: string; en: string }> = {
  mirror: { emoji: "🪞", ar: "سؤال المراية", en: "Mirror" },
  hotseat: { emoji: "🪑", ar: "الكرسي الحار", en: "Hot Seat" },
  timebomb: { emoji: "⏳", ar: "قنبلة موقوتة", en: "Time Bomb" },
  liedetector: { emoji: "🕵️", ar: "كاشف الكذب", en: "Lie Detector" },
  dilemma: { emoji: "⚖️", ar: "معضلة", en: "Dilemma" },
  prediction: { emoji: "🔮", ar: "توقع", en: "Prediction" },
  callback: { emoji: "🎬", ar: "راجعة", en: "Callback" },
  contradiction: { emoji: "🧩", ar: "فخ التناقض", en: "Contradiction Trap" },
  ego: { emoji: "👑", ar: "فخ الإيغو", en: "Ego Trap" },
  hypocrisy: { emoji: "🎭", ar: "فخ النفاق", en: "Hypocrisy Trap" },
  trust: { emoji: "🔐", ar: "امتحان الثقة", en: "Trust Test" },
  reverse: { emoji: "🔄", ar: "الفخ المقلوب", en: "Reverse Trap" },
  truth: { emoji: "🫣", ar: "حقيقة محرجة", en: "Uncomfortable Truth" },
  secret: { emoji: "🤫", ar: "رأي سري", en: "Secret Opinion" },
  conflict: { emoji: "⚔️", ar: "صراع جاي", en: "Future Conflict" },
  default: { emoji: "🤔", ar: "سؤال", en: "Question" },
};

export interface HighlightMoment {
  round: number;
  player: string;
  answer: string;
  reason: string;
}

export interface Callback {
  text: string;
  round?: number;
}

export interface PersonalityBadge {
  player: string;
  badge: string;
  emoji: string;
}

export interface FinalResult {
  finalScore: number;
  title: string;
  summary: string;
  awards: { name: string; winner: string; emoji: string }[];
  advice: string;
  red_flags_p1?: string[];
  red_flags_p2?: string[];
  callbacks?: Callback[];
  highlights?: HighlightMoment[];
  personality_badges?: PersonalityBadge[];
  relationship_analysis?: string;
  final_roast?: string;
  final_mystery?: string;
  winner?: string;
  loser?: string;
  winner_reason?: string;
  loser_type?: "liar" | "naive" | string;
  loser_reason?: string;
  court_sentence?: string;
  troll_advice?: string;
  confessions_reveal?: ConfessionReveal[];
  biggest_leak?: string;
  dossier_cheapest?: string;
  dossier_biggest_lie?: string;
  dossier_verdict?: string;
}

export type GamePhase = "welcome" | "create-room" | "join-room" | "question" | "player1-answer" | "player2-answer" | "analyzing" | "round-result" | "final";
