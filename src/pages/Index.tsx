import { useState, useCallback, useEffect, useRef } from "react";
import { AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { MaintenanceRequiredError, notifyMaintenance } from "@/lib/maintenance";
import { useGameRoom } from "@/hooks/useGameRoom";
import { useLanguage } from "@/i18n/LanguageContext";
import { useEmojiReactions } from "@/hooks/useEmojiReactions";
import WelcomeScreen from "@/components/game/WelcomeScreen";
import AnswerScreen from "@/components/game/AnswerScreen";
import ConfessionsScreen from "@/components/game/ConfessionsScreen";
import RoundResultScreen from "@/components/game/RoundResultScreen";
import FinalResultScreen from "@/components/game/FinalResultScreen";
import LoadingScreen from "@/components/game/LoadingScreen";
import RoomLobby from "@/components/game/RoomLobby";
import ThemeSelector from "@/components/game/ThemeSelector";
import LanguageToggle from "@/components/game/LanguageToggle";
import PageTransition from "@/components/game/PageTransition";
import ProgressTimeline from "@/components/game/ProgressTimeline";
import ParticleBackground from "@/components/game/ParticleBackground";
import EmojiReaction from "@/components/game/EmojiReaction";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { loadSession, saveSession, clearSession, getRoomMembership, getSlotClaim } from "@/lib/session";
import RejoiningScreen, { type RejoinStep } from "@/components/game/RejoiningScreen";
import ConnectionIndicator from "@/components/game/ConnectionIndicator";
import { displayName } from "@/lib/nameUtils";
import { resolvePlayerProfile } from "@/lib/playerProfile";
import { unpackFinalResult } from "@/lib/finalResult";
import { getIntensity } from "@/lib/intensity";
import { roomMemoryCredential } from "@/lib/pairNotebook";
import { QUESTION_TYPE_META, type PlayerScores, type RoundResult, type FinalResult, type QuestionType } from "@/types/game";


const VALID_QUESTION_TYPES = Object.keys(QUESTION_TYPE_META) as QuestionType[];

const coerceQuestionType = (v: string | null | undefined): QuestionType => {
  if (v && VALID_QUESTION_TYPES.includes(v as QuestionType)) return v as QuestionType;
  return "default";
};

type AppPhase =
  | "welcome" | "create-room" | "join-room" | "waiting-for-host" | "confessions"
  | "player-answer" | "waiting-for-partner" | "analyzing" | "round-result" | "final"
  | "rejoining" | "partner-left";

const Index = () => {
  const [phase, setPhase] = useState<AppPhase>("rejoining");
  const [player1Name, setPlayer1Name] = useState("");
  const [player2Name, setPlayer2Name] = useState("");
  const [relationshipType] = useState<string>("discovery");
  const [currentRound, setCurrentRound] = useState(1);
  const [currentQuestion, setCurrentQuestion] = useState("");
  const [questionMood, setQuestionMood] = useState("🤔");
  const [questionType, setQuestionType] = useState<QuestionType>("default");
  const [difficultyLabel, setDifficultyLabel] = useState<string>("soft");
  const [resumeAfterRestore, setResumeAfterRestore] = useState(false);
  const [allRoundResults, setAllRoundResults] = useState<RoundResult[]>([]);
  const [currentRoundAnswers, setCurrentRoundAnswers] = useState<{ p1: string; p2: string } | null>(null);
  const [currentRoundScores, setCurrentRoundScores] = useState<{
    player1: PlayerScores; player2: PlayerScores; coupleVerdict: string; compatibilityScore: number;
  } | null>(null);
  const [finalResult, setFinalResult] = useState<FinalResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [createRoomName, setCreateRoomName] = useState("");
  const [initialJoinCode, setInitialJoinCode] = useState("");
  const [inviteToken, setInviteToken] = useState("");
  const [rejoinStep, setRejoinStep] = useState<RejoinStep>("room");
  const [rejoinError, setRejoinError] = useState<string | null>(null);
  const [rejoinTick, setRejoinTick] = useState(0);
  const restoreGeneration = useRef(0);

  const { lang, t, setLang } = useLanguage();
  const {
    room, playerNumber, isOnline, syncStatus,
    createRoom, joinRoom, updateRoom, restoreSession,
    submitAnswer, waitForBothAnswers, fetchRoundAnswers,
    saveRoundResult, saveFinalResult,
    waitForRoundResult, waitForFinalResult,
    leaveRoom, rematchRoom, isRoomActive,
  } = useGameRoom();
  const TOTAL_ROUNDS = room?.total_rounds === 5 ? 5 : 10;
  const [rematchLoading, setRematchLoading] = useState(false);
  useEffect(() => {
    if (playerNumber === 2 && (room?.language === "ar" || room?.language === "en")) setLang(room.language);
  }, [playerNumber, room?.language, setLang]);
  useEffect(() => {
    if (playerNumber === 1 && room?.id && ["waiting", "ready"].includes(room.phase) && room.language !== lang) void updateRoom({ language: lang }).catch(() => {});
  }, [lang, playerNumber, room?.id, room?.phase, room?.language, updateRoom]);
  const [confessionGuessed, setConfessionGuessed] = useState(false);
  const confessionCallback = currentRoundScores?.player1?.confession_callback;

  const { incomingReaction, sendReaction } = useEmojiReactions(room?.id, playerNumber);
  const [reactionTrigger, setReactionTrigger] = useState(false);
  const [reactionEmoji, setReactionEmoji] = useState("😂");

  // Handle incoming reactions from partner
  useEffect(() => {
    if (incomingReaction?.emoji === "NUDGE") {
      if (navigator.vibrate) navigator.vibrate([30, 60, 30]);
      const who = playerNumber === 1 ? room?.player2_name : room?.player1_name;
      const n = who ? displayName(who, lang) : (lang === "ar" ? "صاحبك" : "Your partner");
      toast(lang === "ar" ? `${n} نغزك: فيق وسربي راسك! 😏` : `${n} nudged you: hurry up! 😏`, { icon: "👉", duration: 4000, position: "top-center", className: "judge-toast" });
      return;
    }
    if (incomingReaction) {
      setReactionEmoji(incomingReaction.emoji);
      setReactionTrigger(true);
      const timer = setTimeout(() => setReactionTrigger(false), 100);
      return () => clearTimeout(timer);
    }
  }, [incomingReaction]);


  // Fallback: fetch answers from DB when entering round-result phase if missing
  useEffect(() => {
    if (phase === "round-result" && !currentRoundAnswers && room?.id) {
      const fetchFallback = async () => {
        const answers = await fetchRoundAnswers(currentRound);
        if (answers) setCurrentRoundAnswers(answers);
      };
      fetchFallback();
    }
  }, [phase, currentRoundAnswers, currentRound, room?.id, fetchRoundAnswers]);

  // Resolve real Arabic name + gender via AI for both players whenever names appear.
  // Result is cached in localStorage so display & avatars stay consistent.
  const [profileTick, setProfileTick] = useState(0);
  useEffect(() => {
    const tasks: Promise<unknown>[] = [];
    if (player1Name?.trim()) tasks.push(resolvePlayerProfile(player1Name));
    if (player2Name?.trim()) tasks.push(resolvePlayerProfile(player2Name));
    if (room?.player1_name) tasks.push(resolvePlayerProfile(room.player1_name));
    if (room?.player2_name) tasks.push(resolvePlayerProfile(room.player2_name));
    if (createRoomName?.trim()) tasks.push(resolvePlayerProfile(createRoomName));
    if (tasks.length) Promise.allSettled(tasks).then(() => setProfileTick(t => t + 1));
  }, [player1Name, player2Name, room?.player1_name, room?.player2_name, createRoomName]);

  // Auto-detect ?join=CODE (+ &t=TOKEN) in URL OR restore previous session
  useEffect(() => {
    let active = true;
    const generation = ++restoreGeneration.current;
    const isCurrent = () => active && generation === restoreGeneration.current;
    const params = new URLSearchParams(window.location.search);
    const joinCode = params.get("join");
    const urlToken = params.get("t") || "";
    if (joinCode && joinCode.length >= 4) {
      const code = joinCode.toUpperCase();
      window.history.replaceState({}, "", window.location.pathname);
      if (urlToken) setInviteToken(urlToken);
      const claim = urlToken ? getSlotClaim(code, urlToken) : null;
      const membership = getRoomMembership(code);
      const known = claim || membership;
      if (known) {
        // This device already owns a slot in that room → silently rejoin instead of "room is full"
        setInitialJoinCode(code);
        setRejoinError(null);
        setRejoinStep("room");
        (async () => {
          const ok = await joinRoom(code, known.playerName || "", { token: urlToken || undefined, isCurrent });
          if (!isCurrent()) return;
          if (!ok) {
            setPhase("join-room");
          } else {
            setRejoinTick(x => x + 1);
          }
        })();
        return () => { active = false; };
      }
      setInitialJoinCode(code);
      setPhase("join-room");
      return;
    }




    const saved = loadSession();
    if (!saved) {
      setPhase("welcome");
      return;
    }

    setRejoinError(null);
    setRejoinStep("room");

    (async () => {
      try {
        const restored = await restoreSession(saved, isCurrent);
        if (!isCurrent()) return;
        if (!restored) {
          setRejoinError("not-found");
          return;
        }
        if (restored.phase === "abandoned") {
          setPhase("partner-left");
          return;
        }
        // Validate session matches server room state
        const expectedName = saved.playerNumber === 1 ? restored.player1_name : restored.player2_name;
        if (restored.room_code !== saved.roomCode) {
          clearSession();
          setRejoinError("mismatch");
          return;
        }
        if (expectedName && saved.playerName.trim().toLowerCase() !== expectedName.trim().toLowerCase()) {
          clearSession();
          setRejoinError("mismatch");
          return;
        }

        setPlayer1Name(restored.player1_name);
        setPlayer2Name(restored.player2_name || "");
        setCurrentRound(restored.current_round || 1);
        if (restored.current_question) setCurrentQuestion(restored.current_question);
        if (restored.question_mood) setQuestionMood(restored.question_mood);
        setQuestionType(coerceQuestionType(restored.question_type));
        setDifficultyLabel(restored.difficulty_label || "soft");

        setRejoinStep("results");
        // Restore prior round results so timeline + final analysis stay correct
        const { data: priorResults } = await supabase
          .from("game_round_results")
          .select("*")
          .eq("room_id", restored.id)
          .order("round_number", { ascending: true });
        if (!isCurrent()) return;

        setRejoinStep("answers");
        if (priorResults?.length) {
          const { data: priorAnswers } = await supabase
            .from("game_answers")
            .select("*")
            .eq("room_id", restored.id);
          if (!isCurrent()) return;
          const byRound = (n: number) => {
            const p1 = priorAnswers?.find((a: any) => a.round_number === n && a.player_number === 1);
            const p2 = priorAnswers?.find((a: any) => a.round_number === n && a.player_number === 2);
            return { p1: p1?.answer || "", p2: p2?.answer || "" };
          };
          const results: RoundResult[] = priorResults.map((r: any) => {
            const ans = byRound(r.round_number);
            return {
              question: (restored.previous_questions || [])[r.round_number - 1] || "",
              player1Answer: ans.p1,
              player2Answer: ans.p2,
              player1Scores: r.player1_scores as unknown as PlayerScores,
              player2Scores: r.player2_scores as unknown as PlayerScores,
              coupleVerdict: r.couple_verdict,
              compatibilityScore: r.compatibility_score,
            };
          });
          setAllRoundResults(results);
        }

        setRejoinStep("done");

        const p = restored.phase;
        if (p === "waiting") {
          if (saved.playerNumber === 1) { setCreateRoomName(saved.playerName); setPhase("create-room"); }
          else setPhase("welcome");
        } else if (p === "ready") {
          if (saved.playerNumber === 1) { setCreateRoomName(saved.playerName); setPhase("create-room"); }
          else setPhase("waiting-for-host");
        } else if (p === "confessions") {
          setPhase("confessions");
        } else if (p === "answering") {
          const { data: myAns } = await supabase
            .from("game_answers")
            .select("id")
            .eq("room_id", restored.id)
            .eq("round_number", restored.current_round)
            .eq("player_number", saved.playerNumber)
            .maybeSingle();
          if (!isCurrent()) return;
          if (myAns) setResumeAfterRestore(true);
          setPhase(myAns ? "waiting-for-partner" : "player-answer");
        } else if (p === "round-result") {
          const { data: rr } = await supabase
            .from("game_round_results")
            .select("*")
            .eq("room_id", restored.id)
            .eq("round_number", restored.current_round)
            .maybeSingle();
          const { data: ans } = await supabase
            .from("game_answers")
            .select("*")
            .eq("room_id", restored.id)
            .eq("round_number", restored.current_round);
          if (!isCurrent()) return;
          if (!rr) throw new Error(lang === "ar" ? "الحكم ما تحملش، عاود جرب" : "Could not load the verdict, please retry");
          if (rr) {
            setCurrentRoundScores({
              player1: rr.player1_scores as unknown as PlayerScores,
              player2: rr.player2_scores as unknown as PlayerScores,
              coupleVerdict: rr.couple_verdict,
              compatibilityScore: rr.compatibility_score,
            });
          }
          if (ans?.length) {
            const p1 = ans.find((a: any) => a.player_number === 1);
            const p2 = ans.find((a: any) => a.player_number === 2);
            setCurrentRoundAnswers({ p1: p1?.answer || "", p2: p2?.answer || "" });
          }
          setPhase("round-result");
        } else if (p === "final") {
          const { data: fr } = await supabase
            .from("game_final_results")
            .select("*")
            .eq("room_id", restored.id)
            .maybeSingle();
          if (!isCurrent()) return;
          if (fr) {
            setFinalResult(unpackFinalResult(fr));
            setPhase("final");
          } else throw new Error(lang === "ar" ? "النتيجة ما تحملاتش، عاود جرب" : "Could not load the final result, please retry");
        } else {
          setPhase("welcome");
        }
      } catch (e: any) {
        if (!isCurrent()) return;
        setRejoinError(e?.message || "error");
      }
    })();
    return () => { active = false; };
  }, [restoreSession, rejoinTick]);

  useEffect(() => {
    if (!isOnline || !room) return;
    if (room.phase === "abandoned" && phase !== "welcome" && phase !== "partner-left") {
      restoreGeneration.current++;
      setLoading(false);
      setPhase("partner-left");
      return;
    }
    if (playerNumber === 1 && phase === "create-room" && room.phase === "ready" && room.player2_name) {
      setPlayer2Name(room.player2_name);
    }
    if (playerNumber === 2 && (phase === "waiting-for-host" || phase === "confessions")) {
      if (room.phase === "confessions") {
        setPlayer1Name(room.player1_name);
        setPlayer2Name(room.player2_name || "");
        setPhase("confessions");
      } else if (room.phase === "answering" && room.current_question) {
        setPlayer1Name(room.player1_name);
        setPlayer2Name(room.player2_name || "");
        setCurrentQuestion(room.current_question);
        setQuestionMood(room.question_mood || "🤔");
        setCurrentRound(room.current_round);
        setPhase("player-answer");
      }
    }
    if (playerNumber === 2 && (phase === "round-result" || phase === "waiting-for-partner")) {
      if (room.phase === "answering" && room.current_round > currentRound) {
        // Player 2 sees question_b
        setCurrentQuestion(room.current_question || "");
        setQuestionMood(room.question_mood || "🤔");
        setCurrentRound(room.current_round);
        setPhase("player-answer");
      }
    }
  }, [room, isOnline, playerNumber, phase, currentRound]);

  // Refresh session timestamp whenever the room advances, so it doesn't expire mid-game
  useEffect(() => {
    if (!room?.id || ["rejoining", "welcome", "partner-left"].includes(phase) || room.phase === "abandoned") return;
    const name = playerNumber === 1 ? room.player1_name : (room.player2_name || "");
    if (!name) return;
    saveSession({
      roomId: room.id,
      roomCode: room.room_code,
      playerNumber,
      playerName: name,
      partnerName: playerNumber === 1 ? (room.player2_name || "") : room.player1_name,
    });
  }, [phase, room?.id, room?.phase, room?.current_round, playerNumber, room?.player1_name, room?.player2_name, room?.room_code]);

  // Fallback questions if the AI is completely unreachable (rare, but keeps the game alive)
  const FALLBACK_QUESTIONS = [
    { question: "شنو هي الحاجة لي ديما كتكدب عليها صاحبك/صاحبتك ومكتقولش ليه/ا الحقيقة؟", mood: "🤐" },
    { question: "لو فتحتي تيليفونو/ها دابا، أول حاجة غادي تشيكي عليها شنو؟ بصراحة.", mood: "📱" },
    { question: "شنو الحاجة لي صاحبك/صاحبتك كيدير/كدير وكتنرفز منها بزاف بصح ما كتقولش ليه/ا؟", mood: "😤" },
    { question: "لو خاصك تختار: تنسى صاحبك/صاحبتك ولا تنسى كاع الفلوس ديالك. شنو غادي تختار؟", mood: "💰" },
    { question: "أكبر كذبة قلتيها لصاحبك/صاحبتك وكتحس بحال ما تكشفاتش؟", mood: "💀" },
  ];

  const callAI = useCallback(async (body: Record<string, unknown>) => {
    const attempt = async (): Promise<any> => {
        // Let the server/Gateway finish; a client deadline can discard a billed verdict.
        const { data, error } = await supabase.functions.invoke("couples-game", {
          body: { ...body, roomId: room?.id, memoryCredential: roomMemoryCredential(room?.id, playerNumber), language: room?.language || lang, relationshipType, intensity: getIntensity() },
        });
        if (data?.code === "MAINTENANCE_REQUIRED" || (error?.context instanceof Response && (error.context.status === 402 || error.context.status === 503))) {
          // Only an explicit maintenance code (or known credit response) is terminal.
          const payload = error?.context instanceof Response ? await error.context.clone().json().catch(() => null) : data;
          if (error?.context?.status === 402 || payload?.code === "MAINTENANCE_REQUIRED") {
            notifyMaintenance();
            throw new MaintenanceRequiredError("الفهاماطور مشى يتقهوى");
          }
        }
        if (error) throw new Error(error.message);
        if (data?.error) throw new Error(data.error);
        return data;
    };
    try {
      return await attempt();
    } catch (e1) {
      if (e1 instanceof MaintenanceRequiredError || body.action === "final_analysis") throw e1;
      console.warn("AI attempt 1 failed, retrying:", e1);
      await new Promise(r => setTimeout(r, 1500));
      try {
        return await attempt();
      } catch (e2) {
        if (e2 instanceof MaintenanceRequiredError) throw e2;
        console.error("AI attempt 2 failed:", e2);
        // Last-resort fallback for question generation so the game does not die
        if (body.action === "generate_question") {
          const round = typeof body.roundNumber === "number" ? body.roundNumber : 1;
          const fb = (room?.language || lang) === "en"
            ? { question: ["When you know you're wrong in an argument, do you apologize first or wait for the other person?", "What habit of your partner annoys you but you never mention?", "Would you accept your dream job if it meant not seeing your partner for a year?", "What small lie do you keep telling your partner?", "Who would you trust to manage your money, and why?"][(round - 1) % 5], mood: "🤔" }
            : FALLBACK_QUESTIONS[(round - 1) % FALLBACK_QUESTIONS.length];
          toast("AI ما جاوبش — رجعنا لسؤال احتياطي 🎲", { duration: 4000 });
          return { question: fb.question, mood: fb.mood, level: 1, mode: "Entertainment" };
        }
        throw e2;
      }
    }
  }, [lang, relationshipType, room?.id, room?.language, playerNumber]);

  const handleCreateRoom = async (name: string) => {
    if (!name.trim()) { setPhase("create-room"); setCreateRoomName(""); return; }
    setCreateRoomName(name);
    setPlayer1Name(name);
    const code = await createRoom(name, "discovery");
    if (code) setPhase("create-room");
  };

  const handleJoinRoom = () => setPhase("join-room");

  const handleJoinSubmit = async (code: string, name: string) => {
    const success = await joinRoom(code, name, { token: inviteToken || undefined });
    if (success) {
      setPlayer2Name(name);
      setPhase("waiting-for-host");
      toast.success(t("lobby.joinedSuccess"));
    }
  };

  const beginFirstRound = useCallback(async () => {
    if (!room?.player1_name || !room?.player2_name || playerNumber !== 1) return;
    setLoading(true);
    try {
      let data: any;
      try {
        data = await callAI({
          action: "generate_question", roomCode: room.room_code, player1Name: room.player1_name, player2Name: room.player2_name,
          previousQuestions: [], roundNumber: 1, totalRounds: TOTAL_ROUNDS, gameMode: "Mixed", allAnswers: [],
        });
        if (!data?.question) throw new Error("empty");
      } catch (e) {
        if (e instanceof MaintenanceRequiredError) throw e;
        // Never leave the partner waiting: start round 1 with an offline question.
        data = { ...FALLBACK_QUESTIONS[0], question_type: "default", difficulty_label: "soft" };
      }
      if (!isRoomActive()) return;
      await updateRoom({
        phase: "answering", current_question: data.question, current_question_b: data.question,
        question_mood: data.mood || "🤔",
        current_surprise: data.surprise || "", current_round: 1, previous_questions: [data.question],
        question_type: data.question_type || "default",
        difficulty_label: data.difficulty_label || "soft",
      });
      setCurrentQuestion(data.question);
      setQuestionMood(data.mood || "🤔");
      setQuestionType(coerceQuestionType(data.question_type));
      setDifficultyLabel(data.difficulty_label || "soft");
      setPhase("player-answer");
      if (data.dark_humor_interruption) {
        setTimeout(() => toast(data.dark_humor_interruption, { icon: "😈", duration: 14000, closeButton: true, position: "top-center", className: "judge-toast" }), 3000);
      }
    } catch (e: any) {
      if (isRoomActive()) toast.error(e.message || t("error.generic"));
    } finally { setLoading(false); }
  }, [room?.id, room?.room_code, room?.player1_name, room?.player2_name, playerNumber, TOTAL_ROUNDS, callAI, updateRoom, t]);

  const handleOnlineStart = async () => {
    if (!room?.player1_name || !room?.player2_name) return;
    setPlayer1Name(room.player1_name);
    setPlayer2Name(room.player2_name);
    setCurrentRound(1);
    setAllRoundResults([]);
    // Opening confessions step removed: go straight to round 1; secret traps stay random mid-rounds.
    await beginFirstRound();
  };

  const [partnerSubmitted, setPartnerSubmitted] = useState(false);
  useEffect(() => {
    setPartnerSubmitted(false);
    if (phase !== "player-answer" || !isOnline || !room?.id) return;
    const other = playerNumber === 1 ? 2 : 1;
    let stop = false;
    const check = async () => {
      const { data } = await supabase.from("game_answers").select("id").eq("room_id", room.id).eq("round_number", currentRound).eq("player_number", other).maybeSingle();
      if (!stop && data) { setPartnerSubmitted(true); return; }
      if (!stop) t2 = setTimeout(check, 2000);
    };
    let t2: ReturnType<typeof setTimeout> = setTimeout(check, 500);
    return () => { stop = true; clearTimeout(t2); };
  }, [phase, isOnline, room?.id, currentRound, playerNumber]);

  useEffect(() => {
    setConfessionGuessed(false);
  }, [room?.id, currentRound, confessionCallback?.id]);

  useEffect(() => {
    if (phase !== "round-result" || !room?.id || !confessionCallback?.id || confessionGuessed) return;
    const callbackId = confessionCallback.id;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const checkGuess = async () => {
      try {
        const { data } = await supabase.functions.invoke("couples-game", {
          body: { action: "get_confessions", roomId: room.id, playerNumber },
        });
        if (!stopped && data?.callback?.id === callbackId && data.callback.round === currentRound && data.callback.guessed) {
          setConfessionGuessed(true);
          return;
        }
      } catch { /* the next poll retries */ }
      if (!stopped) timer = setTimeout(checkGuess, 2000);
    };
    void checkGuess();
    return () => { stopped = true; clearTimeout(timer); };
  }, [phase, room?.id, playerNumber, currentRound, confessionCallback?.id, confessionGuessed]);

  const handleGuessConfession = async (guess: "friend" | "fake") => {
    if (!room?.id || !confessionCallback?.id) return;
    try {
      await callAI({
        action: "guess_confession", roomId: room.id, playerNumber,
        confessionId: confessionCallback.id, guess,
      });
      setConfessionGuessed(true);
      toast(lang === "ar" ? "تخمينك تسجل فالسر 🤫" : "Your guess is sealed 🤫", { position: "top-center" });
    } catch (e: any) {
      toast.error(e.message || t("error.generic"));
      throw e;
    }
  };

  const handleSubmitAnswer = async (answer: string) => {
    if (isOnline) {
      const saved = await submitAnswer(currentRound, answer);
      if (!saved) { toast.error(lang === "ar" ? "الجواب ما تسجلش، عاود صيفطو" : "Your answer wasn't saved, send it again"); return; }
      setPhase("waiting-for-partner");
      await continueAfterSubmit();
    }
  };

  // Shared by a fresh submission and a refresh after the answer was already saved.
  const continueAfterSubmit = async () => {
    {
      setLoading(true);
      if (playerNumber === 1) {
        const answers = await waitForBothAnswers(currentRound);
        if (!answers) { setLoading(false); if (!isRoomActive()) return; toast.error(t("error.timeout")); setPhase("player-answer"); return; }
        setCurrentRoundAnswers(answers);
        try {
          const data = await callAI({
            action: "analyze_answers", roomId: room?.id, roomCode: room?.room_code, player1Name, player2Name,
            player1Answer: answers.p1, player2Answer: answers.p2,
            previousQuestions: room?.previous_questions || [],
            roundNumber: currentRound, totalRounds: TOTAL_ROUNDS, gameMode: "Mixed", allAnswers: allRoundResults,
          });
          if (!isRoomActive()) return;
          await saveRoundResult(currentRound, data);
          await updateRoom({ phase: "round-result" });
          const roundResult: RoundResult = {
            question: currentQuestion, player1Answer: answers.p1, player2Answer: answers.p2,
            player1Scores: data.player1, player2Scores: data.player2,
            coupleVerdict: data.coupleVerdict, compatibilityScore: data.compatibilityScore,
            questionType,
            difficultyLabel,
          };
          
          setCurrentRoundScores({
            player1: data.player1, player2: data.player2,
            coupleVerdict: data.coupleVerdict, compatibilityScore: data.compatibilityScore,
          });
          setAllRoundResults(prev => [...prev, roundResult]);
          setPhase("round-result");
          if (data.contradiction_alert) {
            setTimeout(() => toast(`🕵️ ${data.contradiction_alert}`, { duration: 14000, closeButton: true, position: "top-center", className: "judge-toast" }), 2000);
          }
        } catch (e: any) {
          if (!isRoomActive()) return;
          toast.error(e.message || t("error.analysis"));
          setPhase("player-answer");
        }
      } else {
        const result = await waitForRoundResult(currentRound);
        if (!result) { setLoading(false); if (!isRoomActive()) return; toast.error(t("error.timeout")); setPhase("player-answer"); return; }
        // Player 2: fetch answers from DB
        const answers = await fetchRoundAnswers(currentRound);
        if (!isRoomActive()) return;
        if (answers) setCurrentRoundAnswers(answers);
        setCurrentRoundScores({
          player1: result.player1_scores as unknown as PlayerScores,
          player2: result.player2_scores as unknown as PlayerScores,
          coupleVerdict: result.couple_verdict, compatibilityScore: result.compatibility_score,
        });
        // Also add to allRoundResults for Player 2
        setAllRoundResults(prev => [...prev, {
          question: currentQuestion,
          player1Answer: answers?.p1 || "",
          player2Answer: answers?.p2 || "",
          player1Scores: result.player1_scores as unknown as PlayerScores,
          player2Scores: result.player2_scores as unknown as PlayerScores,
          coupleVerdict: result.couple_verdict,
          compatibilityScore: result.compatibility_score,
          questionType,
          difficultyLabel,
        }]);
        setPhase("round-result");
      }
      setLoading(false);
    }
  };

  const handleNextRound = async () => {
    if (currentRound >= TOTAL_ROUNDS) {
      if (isOnline && playerNumber === 1) {
        setPhase("analyzing"); setLoading(true);
        try {
          const data = await callAI({
            action: "final_analysis", roomId: room?.id, player1Name, player2Name,
            allAnswers: allRoundResults, gameMode: "Mixed", totalRounds: TOTAL_ROUNDS,
          });
          if (!isRoomActive()) return;
          const saved = await saveFinalResult(data);
          if (!saved) throw new Error(lang === "ar" ? "النتيجة ما تحفظاتش، عاود جرب" : "The result was not saved, please retry");
          await updateRoom({ phase: "final" });
          setFinalResult(saved); setPhase("final");
        } catch (e: any) { if (isRoomActive()) { toast.error(e.message || t("error.generic")); setPhase("round-result"); } } finally { setLoading(false); }
      } else if (isOnline && playerNumber === 2) {
        setPhase("analyzing"); setLoading(true);
        const result = await waitForFinalResult();
        if (!isRoomActive()) { setLoading(false); return; }
        if (result) {
          setFinalResult(unpackFinalResult(result));
          setPhase("final");
        } else if (isRoomActive()) {
          toast.error(lang === "ar" ? "النتيجة تعطلات، كليكي باش تعاود تشوفها" : "The final result is late, tap to check again");
          setPhase("round-result");
        }
        setLoading(false);
      }
    } else {
      if (isOnline && playerNumber === 1) {
        const nextRound = currentRound + 1;
        setCurrentRound(nextRound); setLoading(true);
        try {
          const prevQ = [...(room?.previous_questions || [])];
          let data: any;
          try {
            data = await callAI({
              action: "generate_question", roomCode: room?.room_code, player1Name, player2Name,
              previousQuestions: prevQ, roundNumber: nextRound, totalRounds: TOTAL_ROUNDS, gameMode: "Mixed", allAnswers: allRoundResults,
            });
            if (!data?.question) throw new Error("empty");
          } catch (e) {
            if (e instanceof MaintenanceRequiredError) throw e;
            // Keep both players moving with an offline question instead of a dead round.
            const unused = FALLBACK_QUESTIONS.filter(q => !prevQ.includes(q.question));
            data = { ...(unused[0] || FALLBACK_QUESTIONS[(nextRound - 1) % FALLBACK_QUESTIONS.length]), question_type: "default", difficulty_label: "soft" };
          }
          if (!isRoomActive()) return;
          await updateRoom({
            phase: "answering", current_question: data.question, current_question_b: data.question,
            question_mood: data.mood || "🤔",
            current_surprise: data.surprise || "", current_round: nextRound, previous_questions: [...prevQ, data.question],
            question_type: data.question_type || "default",
            difficulty_label: data.difficulty_label || "soft",
          });
          setCurrentQuestion(data.question); setQuestionMood(data.mood || "🤔");
          setQuestionType(coerceQuestionType(data.question_type));
          setDifficultyLabel(data.difficulty_label || "soft");
          setPhase("player-answer");
          if (data.dark_humor_interruption) {
            setTimeout(() => toast(data.dark_humor_interruption, { icon: "😈", duration: 14000, closeButton: true, position: "top-center", className: "judge-toast" }), 3000);
          }
        } catch (e: any) { if (isRoomActive()) { toast.error(e.message || t("error.generic")); setCurrentRound(currentRound); } } finally { setLoading(false); }
      }
    }
  };

  const handleRestart = () => {
    restoreGeneration.current++;
    setLoading(false); setResumeAfterRestore(false); setCurrentRoundAnswers(null);
    setPhase("welcome"); setPlayer1Name(""); setPlayer2Name("");
    setCurrentRound(1); setAllRoundResults([]); setFinalResult(null);
    setCurrentRoundScores(null); leaveRoom();
  };

  const handleQuit = async () => {
    try {
      await updateRoom({ phase: "abandoned" });
      handleRestart();
    } catch {
      if (!isRoomActive()) { handleRestart(); return; }
      toast.error(lang === "ar" ? "الخروج ما تسجلش، تأكد من الاتصال وعاود جرب" : "Could not notify your partner. Check your connection and try again.");
    }
  };

  const handleRematch = async () => {
    if (!isOnline || playerNumber !== 1) return;
    setRematchLoading(true);
    const ok = await rematchRoom();
    if (!ok) {
      toast.error(t("error.generic"));
      setRematchLoading(false);
      return;
    }
    // Reset local game state but KEEP room/session intact
    setCurrentRound(1);
    setAllRoundResults([]);
    setFinalResult(null);
    setCurrentRoundScores(null);
    setCurrentRoundAnswers(null);
    setConfessionGuessed(false);
    setCurrentQuestion("");
    setQuestionMood("🤔");
    setQuestionType("default");
    setDifficultyLabel("soft");
    setPhase("create-room");
    setRematchLoading(false);
  };

  const handleRateRound = async (rating: "soft" | "perfect" | "hard") => {
    if (!room) return;
    const { error } = await supabase.from("game_rooms").update({ last_round_rating: rating }).eq("id", room.id);
    if (error) console.error("Rate round error:", error);
  };


  // When host triggers rematch, player 2 sees room.phase return to "ready" — reset & re-enter lobby
  useEffect(() => {
    if (phase === "final" && playerNumber === 2 && room?.phase === "ready") {
      setCurrentRound(1);
      setAllRoundResults([]);
      setFinalResult(null);
      setCurrentRoundScores(null);
      setCurrentRoundAnswers(null);
      setCurrentQuestion("");
      setQuestionMood("🤔");
      setQuestionType("default");
      setDifficultyLabel("soft");
      setPhase("waiting-for-host");
    }
  }, [room?.phase, phase, playerNumber]);

  // Auto-clear saved session once we leave the game (welcome only — keep it during "final" so rematch works)
  useEffect(() => {
    if (phase === "welcome") {
      clearSession();
    }
  }, [phase]);

  useEffect(() => {
    if (!resumeAfterRestore || phase !== "waiting-for-partner" || !room) return;
    setResumeAfterRestore(false);
    void continueAfterSubmit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeAfterRestore, phase, room?.id]);

  if (phase === "rejoining") {
    const saved = loadSession();
    return (
      <RejoiningScreen
        current={rejoinStep}
        error={rejoinError}
        initialCode={saved?.roomCode || ""}
        initialName={saved?.playerName || ""}
        onRetry={() => { setRejoinError(null); setRejoinStep("room"); setRejoinTick(x => x + 1); }}
        onRetryWithCredentials={async (code, name) => {
          // Wipe stale session and try a fresh join (joinRoom auto-detects rejoin via name match).
          clearSession();
          setRejoinError(null);
          const ok = await joinRoom(code, name, { token: inviteToken || undefined });
          if (ok) {
            // Let normal effects/restoration take over by triggering a re-attempt.
            setRejoinStep("room");
            setRejoinTick(x => x + 1);
          } else {
            setRejoinError("mismatch");
          }
        }}
        onCancel={() => { setRejoinError(null); handleRestart(); }}
      />
    );
  }

  if (phase === "partner-left") {
    return (
      <div className="game-shell flex items-center justify-center px-5" dir={lang === "ar" ? "rtl" : "ltr"}>
        <section role="status" className="w-full max-w-sm rounded-3xl border border-border bg-card p-8 text-center space-y-5">
          <span className="text-4xl" aria-hidden="true">🚪</span>
          <h1 className="text-xl font-bold">{lang === "ar" ? "صاحبك خرج من اللعبة" : "Your partner left the game"}</h1>
          <p className="text-muted-foreground">{lang === "ar" ? "هاد الماتش سالا، ما بقاتش خاصك تتسنى." : "This match has ended. You don't need to keep waiting."}</p>
          <Button onClick={handleRestart}>{lang === "ar" ? "رجع للرئيسية" : "Back home"}</Button>
        </section>
      </div>
    );
  }

  // Waiting phases always show the loading screen — never a blank page.
  if (loading || phase === "waiting-for-partner" || phase === "analyzing") {
    const msg = phase === "analyzing" ? t("loading.analyzing")
      : phase === "waiting-for-partner" ? t("loading.waitingPartner")
      : t("loading.preparing");
    const myRaw = playerNumber === 1 ? room?.player1_name : room?.player2_name;
    const partnerRaw = playerNumber === 1 ? room?.player2_name : room?.player1_name;
    const stage = phase === "analyzing" ? "judge"
      : phase === "waiting-for-partner" ? "wait"
      : "duo";
    return <LoadingScreen message={msg} myName={myRaw} partnerName={partnerRaw || null} stage={stage} onNudge={() => sendReaction("NUDGE")} onQuit={handleQuit} />;
  }

  return (
    <div className="game-shell relative flex flex-col" dir={lang === "ar" ? "rtl" : "ltr"}>
      <ParticleBackground variant="mixed" />
      {room && (
        <div className="game-toolbar pointer-events-none fixed z-30">
          <div className="bg-card border border-border/50 rounded-full px-3 sm:px-4 py-1 sm:py-1.5 flex items-center gap-2 sm:gap-3 text-xs text-muted-foreground shadow-sm">
            <span className="font-mono text-[10px] sm:text-[11px] font-medium">{room.room_code}</span>
            <span className="text-muted-foreground/40">•</span>
            <ProgressTimeline
              currentRound={currentRound}
              totalRounds={TOTAL_ROUNDS}
              scores={allRoundResults.map(r => r.compatibilityScore)}
            />
            {phase !== "final" && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" size="icon" title={lang === "ar" ? "خرج من اللعبة" : "Quit game"} aria-label={lang === "ar" ? "خرج من اللعبة" : "Quit game"} className="pointer-events-auto ms-1 -me-1 h-9 w-9 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10">
                    <LogOut size={14} />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent dir={lang === "ar" ? "rtl" : "ltr"}>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{lang === "ar" ? "واش متأكد باغي تخرج؟" : "Quit the game?"}</AlertDialogTitle>
                    <AlertDialogDescription>{lang === "ar" ? "إلا خرجتي، اللعبة غادي تسالى عندك وترجع للصفحة الرئيسية." : "Your game will end on this device and you'll go back home."}</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{lang === "ar" ? "بقى فاللعبة" : "Stay"}</AlertDialogCancel>
                    <AlertDialogAction onClick={handleQuit} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">{lang === "ar" ? "خرج دابا" : "Quit"}</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </div>
      )}

      <AnimatePresence mode="wait">
        {phase === "welcome" && (
          <PageTransition key="welcome" className="flex-1 flex w-full">
            <WelcomeScreen onCreateRoom={handleCreateRoom} onJoinRoom={handleJoinRoom} />
          </PageTransition>
        )}
        {phase === "create-room" && (
          <PageTransition key="create-room" className="game-screen flex flex-col items-center justify-center px-4 sm:px-5">
            {!createRoomName ? (
              <RoomLobby mode="join" onBack={() => setPhase("welcome")} playerName="" onJoin={(_, name) => { if (name.trim()) { setCreateRoomName(name); setPlayer1Name(name); createRoom(name, relationshipType); } }} />
            ) : (
              <RoomLobby mode="create" roomCode={room?.room_code} playerName={displayName(createRoomName, lang)} rawPlayerName={createRoomName} partnerName={room?.player2_name ? displayName(room.player2_name, lang) : null} rawPartnerName={room?.player2_name || undefined} onBack={handleQuit} onStart={handleOnlineStart} totalRounds={TOTAL_ROUNDS} onChangeRounds={(n) => updateRoom({ total_rounds: n } as any).catch(() => toast.error(t("error.generic")))} />
            )}
          </PageTransition>
        )}
        {phase === "join-room" && (
          <PageTransition key="join-room" className="game-screen flex flex-col items-center justify-center px-4 sm:px-5">
            <RoomLobby mode="join" onBack={() => { setPhase("welcome"); setInitialJoinCode(""); }} playerName="" onJoin={handleJoinSubmit} initialCode={initialJoinCode} />
          </PageTransition>
        )}
        {phase === "waiting-for-host" && (
          <PageTransition key="waiting-host" className="game-screen flex flex-col items-center justify-center px-4 sm:px-5">
            <RoomLobby mode="waiting-for-host" roomCode={room?.room_code} playerName={displayName(player2Name, lang)} rawPlayerName={player2Name} partnerName={room?.player1_name ? displayName(room.player1_name, lang) : null} rawPartnerName={room?.player1_name || undefined} onBack={handleQuit} totalRounds={TOTAL_ROUNDS} />
          </PageTransition>
        )}
        {phase === "confessions" && room?.id && (
          <PageTransition key={`confessions-${playerNumber}`} className="min-h-screen">
            <ConfessionsScreen
              roomId={room.id}
              playerNumber={playerNumber}
              partnerName={displayName(playerNumber === 1 ? player2Name : player1Name, lang)}
              isHost={playerNumber === 1}
              request={callAI}
              onBothDone={beginFirstRound}
            />
          </PageTransition>
        )}
        {phase === "player-answer" && (
          <PageTransition key={`answer-${currentRound}-${playerNumber}`} className="min-h-screen">
            <AnswerScreen playerName={displayName(playerNumber === 1 ? player1Name : player2Name, lang)} playerNumber={playerNumber} roundNumber={currentRound} totalRounds={TOTAL_ROUNDS} question={currentQuestion} questionMood={questionMood} questionType={questionType} difficultyLabel={difficultyLabel} roomCode={room?.room_code} onSubmit={handleSubmitAnswer} partnerSubmitted={partnerSubmitted} partnerName={displayName(playerNumber === 1 ? player2Name : player1Name, lang)} />
          </PageTransition>
        )}
        {phase === "round-result" && currentRoundScores && (
          <PageTransition key={`result-${currentRound}`} className="min-h-screen">
            <RoundResultScreen roundNumber={currentRound} player1Name={displayName(player1Name, lang)} player2Name={displayName(player2Name, lang)} player1Scores={currentRoundScores.player1} player2Scores={currentRoundScores.player2} coupleVerdict={currentRoundScores.coupleVerdict} compatibilityScore={currentRoundScores.compatibilityScore} onNext={handleNextRound} isLastRound={currentRound >= TOTAL_ROUNDS} question={currentQuestion} player1Answer={currentRoundAnswers?.p1} player2Answer={currentRoundAnswers?.p2} onRateRound={handleRateRound} questionType={questionType} canAdvance={!isOnline || playerNumber === 1} playerNumber={playerNumber} confessionCallback={confessionCallback} confessionGuessed={confessionGuessed} onGuessConfession={handleGuessConfession} roomId={isOnline ? room?.id : undefined} />
          </PageTransition>
        )}
        {phase === "final" && finalResult && (
          <PageTransition key="final" className="min-h-screen">
            <FinalResultScreen player1Name={displayName(player1Name, lang)} player2Name={displayName(player2Name, lang)} result={finalResult} allRoundResults={allRoundResults} onRestart={handleRestart} onRematch={handleRematch} rematchLoading={rematchLoading} canRematch={isOnline && playerNumber === 1} roomCode={room?.room_code} playerNumber={playerNumber === 2 ? 2 : 1} playerName={playerNumber === 2 ? player2Name : player1Name} />
          </PageTransition>
        )}
      </AnimatePresence>
      
      {/* Emoji Reactions */}
      <EmojiReaction emoji={reactionEmoji} trigger={reactionTrigger} />

      <ThemeSelector />
      {phase === "welcome" && <LanguageToggle />}
      <ConnectionIndicator syncStatus={syncStatus} />
    </div>
  );
};

export default Index;
