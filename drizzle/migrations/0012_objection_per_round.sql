ALTER TABLE public.room_objections DROP CONSTRAINT IF EXISTS room_objections_room_id_player_number_key;
DROP INDEX IF EXISTS public.room_objections_room_id_player_number_key;
CREATE UNIQUE INDEX IF NOT EXISTS room_objections_room_player_round_key ON public.room_objections (room_id, player_number, round_number);