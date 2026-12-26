CREATE TABLE public.memory_players (
 id uuid PRIMARY KEY, token_hash text NOT NULL, enabled boolean NOT NULL DEFAULT true,
 version integer NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.memory_players TO service_role;
ALTER TABLE public.memory_players ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.room_memory_members (
 room_id uuid NOT NULL REFERENCES public.game_rooms(id) ON DELETE CASCADE,
 player_number smallint NOT NULL CHECK (player_number IN (1,2)),
 player_id uuid NOT NULL REFERENCES public.memory_players(id),
 match_id uuid NOT NULL, PRIMARY KEY(room_id,player_number), UNIQUE(room_id,player_id)
);
GRANT ALL ON public.room_memory_members TO service_role;
ALTER TABLE public.room_memory_members ENABLE ROW LEVEL SECURITY;
CREATE INDEX room_memory_members_player_idx ON public.room_memory_members(player_id);
CREATE TABLE public.pair_stats (
 pair_key text PRIMARY KEY, player_a_id uuid NOT NULL REFERENCES public.memory_players(id),
 player_b_id uuid NOT NULL REFERENCES public.memory_players(id), matches_count integer NOT NULL DEFAULT 0,
 last_score integer, last_winner_id uuid, updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.pair_stats TO service_role;
ALTER TABLE public.pair_stats ENABLE ROW LEVEL SECURITY;
CREATE INDEX pair_stats_b_idx ON public.pair_stats(player_b_id);
CREATE INDEX pair_stats_a_idx ON public.pair_stats(player_a_id);
CREATE TABLE public.pair_matches (
 match_id uuid PRIMARY KEY, pair_key text NOT NULL REFERENCES public.pair_stats(pair_key) ON DELETE CASCADE,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.pair_matches TO service_role;
ALTER TABLE public.pair_matches ENABLE ROW LEVEL SECURITY;
CREATE INDEX pair_matches_pair_idx ON public.pair_matches(pair_key);
CREATE TABLE public.pair_memories (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), pair_key text NOT NULL REFERENCES public.pair_stats(pair_key) ON DELETE CASCADE,
 match_id uuid NOT NULL REFERENCES public.pair_matches(match_id) ON DELETE CASCADE,
 player_id uuid REFERENCES public.memory_players(id), category text NOT NULL CHECK(category IN ('claim','confession','result','running_joke')),
 content jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.pair_memories TO service_role;
ALTER TABLE public.pair_memories ENABLE ROW LEVEL SECURITY;
CREATE INDEX pair_memories_pair_time_idx ON public.pair_memories(pair_key,created_at DESC);
CREATE INDEX pair_memories_match_idx ON public.pair_memories(match_id);
CREATE INDEX pair_memories_player_idx ON public.pair_memories(player_id);
CREATE TABLE public.room_memory_callbacks (
 room_id uuid NOT NULL REFERENCES public.game_rooms(id) ON DELETE CASCADE,
 match_id uuid NOT NULL, memory_id uuid NOT NULL REFERENCES public.pair_memories(id) ON DELETE CASCADE,
 created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(match_id,memory_id)
);
GRANT ALL ON public.room_memory_callbacks TO service_role;
ALTER TABLE public.room_memory_callbacks ENABLE ROW LEVEL SECURITY;
CREATE INDEX room_memory_callbacks_room_idx ON public.room_memory_callbacks(room_id);
CREATE INDEX room_memory_callbacks_memory_idx ON public.room_memory_callbacks(memory_id);

CREATE FUNCTION public.memory_enter_room(p_id uuid,p_hash text,p_name text,p_code text,p_create boolean,p_relationship text DEFAULT 'discovery',p_rounds integer DEFAULT 10)
RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE r public.game_rooms; n integer; m uuid; known_hash text;
BEGIN
 IF p_hash !~ '^[0-9a-f]{64}$' OR char_length(p_name) NOT BETWEEN 1 AND 50 OR p_code !~ '^[A-Z0-9]{6}$' OR p_rounds NOT IN (5,10) THEN RAISE EXCEPTION 'Invalid input'; END IF;
 INSERT INTO public.memory_players(id,token_hash) VALUES(p_id,p_hash) ON CONFLICT(id) DO NOTHING;
 SELECT token_hash INTO known_hash FROM public.memory_players WHERE id=p_id;
 IF known_hash IS DISTINCT FROM p_hash THEN RAISE EXCEPTION 'Invalid credential'; END IF;
 IF p_create THEN
  INSERT INTO public.game_rooms(room_code,player1_name,relationship_type,total_rounds) VALUES(p_code,p_name,p_relationship,p_rounds) RETURNING * INTO r;
  m := gen_random_uuid(); n := 1;
 ELSE
  SELECT * INTO r FROM public.game_rooms WHERE room_code=p_code AND created_at>now()-interval '24 hours' AND phase<>'abandoned' FOR UPDATE;
  IF r.id IS NULL THEN RAISE EXCEPTION 'Room not active'; END IF;
  SELECT player_number,match_id INTO n,m FROM public.room_memory_members WHERE room_id=r.id AND player_id=p_id;
  IF n IS NULL THEN
   IF r.phase<>'waiting' OR r.player2_name IS NOT NULL THEN RAISE EXCEPTION 'Room full'; END IF;
   SELECT match_id INTO m FROM public.room_memory_members WHERE room_id=r.id AND player_number=1;
   IF m IS NULL THEN RAISE EXCEPTION 'Legacy room'; END IF;
   n := 2;
   UPDATE public.game_rooms SET player2_name=p_name,phase='ready' WHERE id=r.id RETURNING * INTO r;
  END IF;
 END IF;
 INSERT INTO public.room_memory_members(room_id,player_number,player_id,match_id) VALUES(r.id,n,p_id,m) ON CONFLICT(room_id,player_number) DO NOTHING;
 RETURN jsonb_build_object('room',to_jsonb(r),'playerNumber',n);
END; $$;
REVOKE ALL ON FUNCTION public.memory_enter_room(uuid,text,text,text,boolean,text,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.memory_enter_room(uuid,text,text,text,boolean,text,integer) TO service_role;

CREATE FUNCTION public.memory_set_enabled(p_id uuid,p_hash text,p_enabled boolean,p_forget boolean DEFAULT false)
RETURNS boolean LANGUAGE plpgsql SET search_path=public AS $$
DECLARE valid uuid;
BEGIN
 SELECT id INTO valid FROM public.memory_players WHERE id=p_id AND token_hash=p_hash FOR UPDATE;
 IF valid IS NULL THEN RETURN false; END IF;
 UPDATE public.memory_players SET enabled=p_enabled,version=version+1 WHERE id=p_id;
 IF p_forget THEN
  DELETE FROM public.pair_stats WHERE player_a_id=p_id OR player_b_id=p_id;
 END IF;
 RETURN true;
END; $$;
REVOKE ALL ON FUNCTION public.memory_set_enabled(uuid,text,boolean,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.memory_set_enabled(uuid,text,boolean,boolean) TO service_role;

CREATE FUNCTION public.memory_save_match(p_room uuid,p_match uuid,p_a uuid,p_b uuid,p_version_a integer,p_version_b integer,p_score integer,p_winner uuid,p_facts jsonb)
RETURNS boolean LANGUAGE plpgsql SET search_path=public AS $$
DECLARE k text; fresh uuid;
BEGIN
 PERFORM id FROM public.memory_players WHERE id IN (p_a,p_b) ORDER BY id FOR UPDATE;
 IF NOT EXISTS(SELECT 1 FROM public.memory_players WHERE id=p_a AND enabled AND version=p_version_a) OR NOT EXISTS(SELECT 1 FROM public.memory_players WHERE id=p_b AND enabled AND version=p_version_b) THEN RETURN false; END IF;
 IF (SELECT count(*) FROM public.room_memory_members WHERE room_id=p_room AND match_id=p_match AND player_id IN(p_a,p_b))<>2 OR p_a=p_b THEN RETURN false; END IF;
 k := least(p_a::text,p_b::text)||'::'||greatest(p_a::text,p_b::text);
 INSERT INTO public.pair_stats(pair_key,player_a_id,player_b_id) VALUES(k,least(p_a::text,p_b::text)::uuid,greatest(p_a::text,p_b::text)::uuid) ON CONFLICT DO NOTHING;
 INSERT INTO public.pair_matches(match_id,pair_key) VALUES(p_match,k) ON CONFLICT DO NOTHING RETURNING match_id INTO fresh;
 IF fresh IS NULL THEN RETURN false; END IF;
 UPDATE public.pair_stats SET matches_count=matches_count+1,last_score=p_score,last_winner_id=p_winner,updated_at=now() WHERE pair_key=k;
 INSERT INTO public.pair_memories(pair_key,match_id,player_id,category,content)
 SELECT k,p_match,(f->>'player_id')::uuid,f->>'category',f->'content' FROM jsonb_array_elements(p_facts) f;
 DELETE FROM public.pair_memories WHERE pair_key=k AND id NOT IN(SELECT id FROM public.pair_memories WHERE pair_key=k ORDER BY created_at DESC,id DESC LIMIT 60);
 DELETE FROM public.pair_matches WHERE pair_key=k AND match_id NOT IN(SELECT match_id FROM public.pair_matches WHERE pair_key=k ORDER BY created_at DESC LIMIT 20);
 RETURN true;
END; $$;
REVOKE ALL ON FUNCTION public.memory_save_match(uuid,uuid,uuid,uuid,integer,integer,integer,uuid,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.memory_save_match(uuid,uuid,uuid,uuid,integer,integer,integer,uuid,jsonb) TO service_role;