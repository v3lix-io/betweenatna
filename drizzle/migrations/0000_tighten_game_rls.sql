-- player_profiles: only the backend (service role) may access
DROP POLICY IF EXISTS "Anyone can insert profiles" ON public.player_profiles;
DROP POLICY IF EXISTS "Anyone can update profiles" ON public.player_profiles;
DROP POLICY IF EXISTS "Anyone can view profiles" ON public.player_profiles;
REVOKE ALL ON public.player_profiles FROM anon, authenticated;
GRANT ALL ON public.player_profiles TO service_role;

-- game_rooms: only active (<24h) rooms, valid shape
DROP POLICY IF EXISTS "Anyone can create rooms" ON public.game_rooms;
DROP POLICY IF EXISTS "Anyone can update rooms" ON public.game_rooms;
DROP POLICY IF EXISTS "Anyone can view rooms" ON public.game_rooms;
CREATE POLICY "Create valid rooms" ON public.game_rooms FOR INSERT TO anon, authenticated
  WITH CHECK (room_code ~ '^[A-Z0-9]{6}$' AND phase = 'waiting' AND current_round = 1 AND char_length(player1_name) BETWEEN 1 AND 60);
CREATE POLICY "View active rooms" ON public.game_rooms FOR SELECT TO anon, authenticated
  USING (created_at > now() - interval '24 hours');
CREATE POLICY "Update active rooms" ON public.game_rooms FOR UPDATE TO anon, authenticated
  USING (created_at > now() - interval '24 hours' AND phase <> 'abandoned')
  WITH CHECK (current_round BETWEEN 1 AND 11 AND (player2_name IS NULL OR char_length(player2_name) BETWEEN 1 AND 60));

-- game_answers
DROP POLICY IF EXISTS "Anyone can insert answers" ON public.game_answers;
DROP POLICY IF EXISTS "Anyone can view answers" ON public.game_answers;
CREATE POLICY "Insert answers in active rooms" ON public.game_answers FOR INSERT TO anon, authenticated
  WITH CHECK (player_number IN (1,2) AND round_number BETWEEN 1 AND 10 AND char_length(answer) <= 2000
    AND EXISTS (SELECT 1 FROM public.game_rooms r WHERE r.id = room_id AND r.created_at > now() - interval '24 hours' AND r.phase NOT IN ('abandoned','final')));
CREATE POLICY "View answers in active rooms" ON public.game_answers FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.game_rooms r WHERE r.id = room_id AND r.created_at > now() - interval '24 hours'));

-- game_round_results
DROP POLICY IF EXISTS "Anyone can insert results" ON public.game_round_results;
DROP POLICY IF EXISTS "Anyone can view results" ON public.game_round_results;
CREATE POLICY "Insert results in active rooms" ON public.game_round_results FOR INSERT TO anon, authenticated
  WITH CHECK (round_number BETWEEN 1 AND 10 AND compatibility_score BETWEEN 0 AND 100
    AND EXISTS (SELECT 1 FROM public.game_rooms r WHERE r.id = room_id AND r.created_at > now() - interval '24 hours' AND r.phase <> 'abandoned'));
CREATE POLICY "View results in active rooms" ON public.game_round_results FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.game_rooms r WHERE r.id = room_id AND r.created_at > now() - interval '24 hours'));

-- game_final_results
DROP POLICY IF EXISTS "Anyone can insert final results" ON public.game_final_results;
DROP POLICY IF EXISTS "Anyone can view final results" ON public.game_final_results;
CREATE POLICY "Insert final results in active rooms" ON public.game_final_results FOR INSERT TO anon, authenticated
  WITH CHECK (final_score BETWEEN 0 AND 100
    AND EXISTS (SELECT 1 FROM public.game_rooms r WHERE r.id = room_id AND r.created_at > now() - interval '24 hours' AND r.phase <> 'abandoned'));
CREATE POLICY "View final results in active rooms" ON public.game_final_results FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.game_rooms r WHERE r.id = room_id AND r.created_at > now() - interval '24 hours'));