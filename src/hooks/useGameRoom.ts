import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { enterNotebookRoom, roomMemoryCredential } from "@/lib/pairNotebook";
import { unpackFinalResult } from "@/lib/finalResult";
import { useLanguage } from "@/i18n/LanguageContext";
import { saveSession, clearSession, saveRoomMembership, getRoomMembership, getSlotClaim, saveSlotClaim, type SavedSession } from "@/lib/session";

export interface GameRoom {
  id: string;
  room_code: string;
  player1_name: string;
  player2_name: string | null;
  phase: string;
  current_round: number;
  current_question: string | null;
  current_question_b: string | null;
  question_mood: string | null;
  current_surprise: string | null;
  previous_questions: string[];
  relationship_type: string;
  question_type: string | null;
  difficulty_label: string | null;
  language: string | null;
  game_mode: string | null;
  total_rounds: number;
}

const generateRoomCode = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
};

export const useGameRoom = () => {
  const { lang } = useLanguage();
  const [room, setRoom] = useState<GameRoom | null>(null);
  const [playerNumber, setPlayerNumber] = useState<1 | 2>(1);
  const [isOnline, setIsOnline] = useState(false);
  const [syncStatus, setSyncStatus] = useState<"connected" | "reconnecting">("connected");
  const pollRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Id of the room this device is still in; waits and polls stop as soon as it changes.
  const activeRoomRef = useRef<string | null>(null);
  const abandonedRef = useRef(false);
  useEffect(() => { activeRoomRef.current = room?.id ?? null; abandonedRef.current = room?.phase === "abandoned"; }, [room?.id, room?.phase]);
  const stillWaiting = (roomId: string) => activeRoomRef.current === roomId && !abandonedRef.current;

  const parseRoom = (data: any): GameRoom => ({
    ...data,
    previous_questions: (data.previous_questions as string[] | null) || [],
    relationship_type: data.relationship_type || "couples",
    question_type: data.question_type || "default",
    difficulty_label: data.difficulty_label || "soft",
    language: data.language || null,
    game_mode: data.game_mode || null,
    total_rounds: data.total_rounds === 5 ? 5 : 10,
  });

  useEffect(() => {
    if (!room?.id) return;
    const roomId = room.id;

    let alive = true;
    const channel = supabase
      .channel(`room-${roomId}-${Math.random().toString(36).slice(2, 8)}`)
      .on("postgres_changes", {
        event: "UPDATE",
        schema: "public",
        table: "game_rooms",
        filter: `id=eq.${roomId}`,
      }, (payload) => {
        if (!alive) return;
        abandonedRef.current = payload.new.phase === "abandoned";
        setRoom(parseRoom(payload.new));
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") setSyncStatus("connected");
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") setSyncStatus("reconnecting");
      });

    const poll = async () => {
      try {
        const { data, error } = await supabase
          .from("game_rooms")
          .select("*")
          .eq("id", roomId)
          .maybeSingle();
        if (error) throw error;
        if (!alive) return;
        if (data) {
          abandonedRef.current = data.phase === "abandoned";
          setSyncStatus("connected");
          setRoom(prev => {
            const parsed = parseRoom(data);
            if (JSON.stringify(prev) !== JSON.stringify(parsed)) return parsed;
            return prev;
          });
        } else {
          abandonedRef.current = true;
          setRoom(prev => prev ? { ...prev, phase: "abandoned" } : prev);
        }
      } catch (e) {
        setSyncStatus("reconnecting");
        console.warn("Poll error:", e);
      }
      if (!alive) return;
      if (abandonedRef.current) return;
      pollRef.current = setTimeout(poll, 3000);
    };
    pollRef.current = setTimeout(poll, 3000);


    return () => {
      alive = false;
      supabase.removeChannel(channel);
      if (pollRef.current) clearTimeout(pollRef.current);
    };
  }, [room?.id]);

  const createRoom = useCallback(async (playerName: string, relationshipType: string = "couples", totalRounds: 5 | 10 = 10): Promise<string | null> => {
    let roomCode = generateRoomCode();
    let codeFree = false;
    for (let i = 0; i < 10 && !codeFree; i++) {
      const { data: taken, error: lookupError } = await supabase.from("game_rooms").select("id").eq("room_code", roomCode).maybeSingle();
      if (!lookupError && !taken) { codeFree = true; break; }
      roomCode = generateRoomCode();
    }
    if (!codeFree) { toast.error("تعذر إنشاء رمز غرفة، حاول مرة أخرى"); return null; }
    try {
      const entered = await enterNotebookRoom({ action: "create", name: playerName, code: roomCode, relationship: relationshipType, rounds: totalRounds, language: lang });
      if (entered) {
        const parsed = parseRoom(entered.room);
        setRoom(parsed); setPlayerNumber(1); setIsOnline(true);
        saveSession({ roomId: parsed.id, roomCode, playerNumber: 1, playerName });
        saveRoomMembership({ roomId: parsed.id, roomCode, playerNumber: 1, playerName });
        return roomCode;
      }
    } catch { toast.error(lang === "en" ? "Could not create room" : "ما قدرناش نصاوبو الغرفة"); return null; }
    const { data, error } = await supabase.from("game_rooms").insert({
      room_code: roomCode,
      player1_name: playerName,
      phase: "waiting",
      relationship_type: relationshipType,
      total_rounds: totalRounds === 5 ? 5 : 10,
      language: lang,
    }).select().single();

    if (error) {
      toast.error("خطأ في إنشاء الغرفة");
      console.error(error);
      return null;
    }

    const parsed = parseRoom(data);
    setRoom(parsed);
    setPlayerNumber(1);
    setIsOnline(true);
    saveSession({ roomId: parsed.id, roomCode: parsed.room_code, playerNumber: 1, playerName });
    saveRoomMembership({ roomId: parsed.id, roomCode: parsed.room_code, playerNumber: 1, playerName });

    return roomCode;
  }, [lang]);

  const joinRoom = useCallback(async (roomCode: string, playerName: string, opts?: { token?: string; isCurrent?: () => boolean }): Promise<boolean> => {
    const code = roomCode.toUpperCase();
    try {
      const entered = await enterNotebookRoom({ action: "join", code, name: playerName });
      if (opts?.isCurrent && !opts.isCurrent()) return false;
      if (entered) {
        const parsed = parseRoom(entered.room);
        const num = entered.playerNumber as 1 | 2;
        const savedName = num === 1 ? parsed.player1_name : (parsed.player2_name || playerName);
        setRoom(parsed); setPlayerNumber(num); setIsOnline(true);
        saveSession({ roomId: parsed.id, roomCode: code, playerNumber: num, playerName: savedName });
        saveRoomMembership({ roomId: parsed.id, roomCode: code, playerNumber: num, playerName: savedName });
        if (opts?.token) saveSlotClaim({ roomCode: code, token: opts.token, playerNumber: num, playerName: savedName, roomId: parsed.id });
        return true;
      }
    } catch { toast.error("الغرفة ممتلئة أو غير متاحة"); return false; }
    const { data, error } = await supabase
      .from("game_rooms")
      .select("*")
      .eq("room_code", code)
      .maybeSingle();

    if (opts?.isCurrent && !opts.isCurrent()) return false;
    if (error || !data) {
      toast.error("الغرفة غير موجودة");
      return false;
    }

    // Invite token claim: this device already owns a slot in this room → always let it back in
    const claim = opts?.token ? getSlotClaim(code, opts.token) : null;
    const membership = getRoomMembership(code);
    const owned = (claim && (!claim.roomId || claim.roomId === data.id))
      ? { playerNumber: claim.playerNumber, playerName: claim.playerName || playerName }
      : (membership && membership.roomId === data.id
        ? { playerNumber: membership.playerNumber, playerName: membership.playerName }
        : null);

    if (owned) {
      const parsed = parseRoom(data);
      const num = owned.playerNumber;
      const savedName = num === 1
        ? (parsed.player1_name || owned.playerName)
        : (parsed.player2_name || owned.playerName);
      // If our slot got emptied server-side, re-take it
      if (num === 2 && !parsed.player2_name && savedName) {
        await supabase.from("game_rooms")
          .update({ player2_name: savedName, phase: parsed.phase === "waiting" ? "ready" : parsed.phase })
          .eq("id", parsed.id);
        parsed.player2_name = savedName;
        if (parsed.phase === "waiting") parsed.phase = "ready";
      }
      if (opts?.isCurrent && !opts.isCurrent()) return false;
      setRoom(parsed);
      setPlayerNumber(num);
      setIsOnline(true);
      saveSession({
        roomId: parsed.id, roomCode: parsed.room_code, playerNumber: num, playerName: savedName,
        partnerName: num === 1 ? (parsed.player2_name || "") : parsed.player1_name,
      });
      saveRoomMembership({ roomId: parsed.id, roomCode: parsed.room_code, playerNumber: num, playerName: savedName });
      if (opts?.token) saveSlotClaim({ roomCode: code, token: opts.token, playerNumber: num, playerName: savedName, roomId: parsed.id });
      return true;
    }


    // Fresh join: only allowed in waiting phase with empty slot
    if (data.phase !== "waiting" || data.player2_name) {
      toast.error("الغرفة ممتلئة أو بدأت اللعبة بالفعل");
      return false;
    }

    const { data: joinedRows, error: updateError } = await supabase
      .from("game_rooms")
      .update({ player2_name: playerName, phase: "ready" })
      .eq("id", data.id)
      .eq("phase", "waiting")
      .is("player2_name", null)
      .select("id");

    if (updateError || !joinedRows?.length) {
      toast.error("خطأ في الانضمام للغرفة");
      return false;
    }

    const parsed = { ...parseRoom(data), player2_name: playerName, phase: "ready" };
    if (opts?.isCurrent && !opts.isCurrent()) return false;
    setRoom(parsed);
    setPlayerNumber(2);
    setIsOnline(true);
    saveSession({ roomId: parsed.id, roomCode: parsed.room_code, playerNumber: 2, playerName, partnerName: parsed.player1_name });
    saveRoomMembership({ roomId: parsed.id, roomCode: parsed.room_code, playerNumber: 2, playerName });
    if (opts?.token) saveSlotClaim({ roomCode: code, token: opts.token, playerNumber: 2, playerName, roomId: parsed.id });

    return true;
  }, []);


  const restoreSession = useCallback(async (s: SavedSession, isCurrent: () => boolean = () => true): Promise<GameRoom | null> => {
    const { data, error } = await supabase
      .from("game_rooms")
      .select("*")
      .eq("id", s.roomId)
      .maybeSingle();
    if (!isCurrent()) return null;
    if (error) throw error;
    if (!data) {
      clearSession();
      return null;
    }
    const parsed = parseRoom(data);
    const expectedName = s.playerNumber === 1 ? parsed.player1_name : parsed.player2_name;
    if (parsed.room_code !== s.roomCode || !expectedName || expectedName.trim().toLowerCase() !== s.playerName.trim().toLowerCase()) {
      throw new Error("mismatch");
    }
    activeRoomRef.current = parsed.id;
    abandonedRef.current = parsed.phase === "abandoned";
    setRoom(parsed);
    setPlayerNumber(s.playerNumber);
    setIsOnline(true);
    return parsed;
  }, []);

  const updateRoom = useCallback(async (updates: Record<string, unknown>) => {
    if (!room?.id) return;
    if (!stillWaiting(room.id)) throw new Error("This game has ended");
    const { data, error } = await supabase.from("game_rooms").update(updates).eq("id", room.id)
      .neq("phase", "abandoned").select("id").maybeSingle();
    if (error) throw error;
    if (!data) throw new Error("This game has ended");
  }, [room?.id]);

  const submitAnswer = useCallback(async (roundNumber: number, answer: string) => {
    if (!room?.id) return false;
    const { error } = await supabase.from("game_answers").upsert({
      room_id: room.id,
      round_number: roundNumber,
      player_number: playerNumber,
      answer,
    }, { onConflict: "room_id,round_number,player_number" });
    if (error) { console.error("submitAnswer error:", error); return false; }
    return true;
  }, [room?.id, playerNumber]);

  const waitForBothAnswers = useCallback(async (roundNumber: number): Promise<{ p1: string; p2: string } | null> => {
    if (!room?.id) return null;
    const maxAttempts = 120;
    const roomId = room.id;
    for (let i = 0; i < maxAttempts; i++) {
      if (!stillWaiting(roomId)) return null;
      const { data } = await supabase
        .from("game_answers")
        .select("*")
        .eq("room_id", room.id)
        .eq("round_number", roundNumber);

      if (data && data.length >= 2) {
        const p1 = data.find((d: any) => d.player_number === 1);
        const p2 = data.find((d: any) => d.player_number === 2);
        if (p1 && p2) return { p1: p1.answer, p2: p2.answer };
      }

      await new Promise(r => setTimeout(r, 2000));
    }
    return null;
  }, [room?.id]);

  const saveRoundResult = useCallback(async (roundNumber: number, result: any) => {
    if (!room?.id) return;
    const { error } = await supabase.from("game_round_results").upsert({
      room_id: room.id,
      round_number: roundNumber,
      player1_scores: result.player1,
      player2_scores: result.player2,
      couple_verdict: result.coupleVerdict,
      compatibility_score: result.compatibilityScore,
    }, { onConflict: "room_id,round_number" });
    if (error) throw error;
  }, [room?.id]);

  const saveFinalResult = useCallback(async (result: any) => {
    if (!room?.id) return;
    const awards = Array.isArray(result.awards) ? result.awards : [];
    const meta = {
      __meta: true,
      red_flags_p1: result.red_flags_p1 || [],
      red_flags_p2: result.red_flags_p2 || [],
      callbacks: result.callbacks || [],
      highlights: result.highlights || [],
      personality_badges: result.personality_badges || [],
      relationship_analysis: result.relationship_analysis || "",
      final_roast: result.final_roast || "",
      final_mystery: result.final_mystery || "",
      winner: result.winner || "",
      loser: result.loser || "",
      winner_reason: result.winner_reason || "",
      loser_type: result.loser_type || "",
      loser_reason: result.loser_reason || "",
      court_sentence: result.court_sentence || "",
      troll_advice: result.troll_advice || "",
      confessions_reveal: result.confessions_reveal || [],
      biggest_leak: result.biggest_leak || "",
      dossier_cheapest: result.dossier_cheapest || "",
      dossier_biggest_lie: result.dossier_biggest_lie || "",
      dossier_verdict: result.dossier_verdict || "",
    };
    const { error } = await supabase.from("game_final_results").upsert({
      room_id: room.id,
      final_score: result.finalScore,
      title: result.title,
      summary: result.summary,
      awards: [...awards, meta],
      advice: result.advice,
    }, { onConflict: "room_id", ignoreDuplicates: true });
    if (error) throw new Error("Could not save the final result. Please try again.");
    // INSERT-only policy: keep the first saved verdict rather than trying an unauthorized UPDATE.
    const { data: saved, error: readError } = await supabase.from("game_final_results")
      .select("*").eq("room_id", room.id).single();
    if (readError || !saved) throw new Error("Could not retrieve the saved final result. Please try again.");
    return unpackFinalResult(saved);
  }, [room?.id]);

  const fetchRoundAnswers = useCallback(async (roundNumber: number): Promise<{ p1: string; p2: string } | null> => {
    if (!room?.id) return null;
    const { data } = await supabase
      .from("game_answers")
      .select("*")
      .eq("room_id", room.id)
      .eq("round_number", roundNumber);
    if (data && data.length >= 2) {
      const p1 = data.find((d: any) => d.player_number === 1);
      const p2 = data.find((d: any) => d.player_number === 2);
      if (p1 && p2) return { p1: p1.answer, p2: p2.answer };
    }
    return null;
  }, [room?.id]);

  const waitForRoundResult = useCallback(async (roundNumber: number) => {
    if (!room?.id) return null;
    const maxAttempts = 120;
    const roomId = room.id;
    for (let i = 0; i < maxAttempts; i++) {
      if (!stillWaiting(roomId)) return null;
      const { data } = await supabase
        .from("game_round_results")
        .select("*")
        .eq("room_id", room.id)
        .eq("round_number", roundNumber)
        .maybeSingle();
      if (data) return data;
      await new Promise(r => setTimeout(r, 2000));
    }
    return null;
  }, [room?.id]);

  const waitForFinalResult = useCallback(async () => {
    if (!room?.id) return null;
    const maxAttempts = 120;
    const roomId = room.id;
    for (let i = 0; i < maxAttempts; i++) {
      if (!stillWaiting(roomId)) return null;
      const { data } = await supabase
        .from("game_final_results")
        .select("*")
        .eq("room_id", room.id)
        .maybeSingle();
      if (data) return data;
      await new Promise(r => setTimeout(r, 2000));
    }
    return null;
  }, [room?.id]);

  const leaveRoom = useCallback(() => {
    activeRoomRef.current = null;
    setRoom(null);
    setIsOnline(false);
    setPlayerNumber(1);
    if (pollRef.current) clearTimeout(pollRef.current);
    clearSession();
  }, []);

  // Resets the current room for a rematch: wipes answers/round/final rows
  // and resets the room phase back to "ready" so host can start again.
  const rematchRoom = useCallback(async (): Promise<boolean> => {
    if (!room?.id) return false;
    const { data, error } = await supabase.functions.invoke("couples-game", {
      body: { action: "reset_room", roomId: room.id, memoryCredential: roomMemoryCredential(room.id, playerNumber) },
    });
    if (error || data?.error) {
      console.error("rematch error:", error || data?.error);
      return false;
    }
    return true;
  }, [room?.id, playerNumber]);

  return {
    room, playerNumber, isOnline, syncStatus,
    createRoom, joinRoom, updateRoom, restoreSession,
    submitAnswer, waitForBothAnswers, fetchRoundAnswers,
    saveRoundResult, saveFinalResult,
    waitForRoundResult, waitForFinalResult,
    leaveRoom, rematchRoom,
    isRoomActive: () => activeRoomRef.current !== null && !abandonedRef.current,
  };
};
