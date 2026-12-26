CREATE UNIQUE INDEX IF NOT EXISTS room_confessions_one_callback_per_round
ON public.room_confessions (room_id, used_in_round)
WHERE used_in_round IS NOT NULL;