DROP POLICY IF EXISTS "Anyone can insert reactions" ON public.game_reactions;
DROP POLICY IF EXISTS "Anyone can read reactions" ON public.game_reactions;
CREATE POLICY "Insert reactions in active rooms" ON public.game_reactions FOR INSERT TO anon, authenticated
WITH CHECK (player_number IN (1,2) AND char_length(emoji) BETWEEN 1 AND 16 AND EXISTS (SELECT 1 FROM public.game_rooms r WHERE r.id = game_reactions.room_id AND r.created_at > now() - interval '24 hours' AND r.phase <> 'abandoned'));
CREATE POLICY "View reactions in active rooms" ON public.game_reactions FOR SELECT TO anon, authenticated
USING (EXISTS (SELECT 1 FROM public.game_rooms r WHERE r.id = game_reactions.room_id AND r.created_at > now() - interval '24 hours'));