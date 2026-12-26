CREATE OR REPLACE FUNCTION public.memory_restart_match(p_room uuid,p_id uuid,p_hash text) RETURNS boolean LANGUAGE plpgsql SET search_path=public AS $$
DECLARE m uuid;
BEGIN
 PERFORM id FROM public.game_rooms WHERE id=p_room AND phase='final' FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.room_memory_members rm JOIN public.memory_players mp ON mp.id=rm.player_id WHERE rm.room_id=p_room AND rm.player_number=1 AND mp.id=p_id AND mp.token_hash=p_hash) THEN RETURN false; END IF;
 DELETE FROM public.game_answers WHERE room_id=p_room;
 DELETE FROM public.game_round_results WHERE room_id=p_room;
 DELETE FROM public.game_final_results WHERE room_id=p_room;
 DELETE FROM public.room_confessions WHERE room_id=p_room;
 DELETE FROM public.room_objections WHERE room_id=p_room;
 DELETE FROM public.secret_tips WHERE room_code=(SELECT room_code FROM public.game_rooms WHERE id=p_room);
 m:=gen_random_uuid();
 UPDATE public.room_memory_members SET match_id=m WHERE room_id=p_room;
 UPDATE public.game_rooms SET phase='ready',current_round=1,current_question=NULL,current_question_b=NULL,question_mood='🤔',current_surprise=NULL,previous_questions='[]'::jsonb WHERE id=p_room;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.memory_restart_match(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.memory_restart_match(uuid,uuid,text) TO service_role;
CREATE OR REPLACE FUNCTION public.memory_claim_callback(p_room uuid,p_match uuid,p_memory uuid,p_a uuid,p_b uuid,p_va integer,p_vb integer) RETURNS boolean LANGUAGE plpgsql SET search_path=public AS $$
DECLARE k text;
BEGIN
 PERFORM id FROM public.memory_players WHERE id IN(p_a,p_b) ORDER BY id FOR UPDATE;
 IF NOT EXISTS(SELECT 1 FROM public.memory_players WHERE id=p_a AND enabled AND version=p_va) OR NOT EXISTS(SELECT 1 FROM public.memory_players WHERE id=p_b AND enabled AND version=p_vb) THEN RETURN false; END IF;
 PERFORM id FROM public.game_rooms WHERE id=p_room FOR UPDATE;
 IF (SELECT count(*) FROM public.room_memory_members WHERE room_id=p_room AND match_id=p_match AND player_id IN(p_a,p_b))<>2 THEN RETURN false; END IF;
 k:=least(p_a::text,p_b::text)||'::'||greatest(p_a::text,p_b::text);
 IF NOT EXISTS(SELECT 1 FROM public.pair_memories WHERE id=p_memory AND pair_key=k AND match_id<>p_match AND player_id IN(p_a,p_b)) THEN RETURN false; END IF;
 IF (SELECT count(*) FROM public.room_memory_callbacks WHERE match_id=p_match)>=2 OR EXISTS(SELECT 1 FROM public.room_memory_callbacks WHERE match_id=p_match AND memory_id=p_memory) THEN RETURN false; END IF;
 INSERT INTO public.room_memory_callbacks(room_id,match_id,memory_id) VALUES(p_room,p_match,p_memory);
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.memory_claim_callback(uuid,uuid,uuid,uuid,uuid,integer,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.memory_claim_callback(uuid,uuid,uuid,uuid,uuid,integer,integer) TO service_role;