ALTER TABLE public.game_rooms ADD COLUMN IF NOT EXISTS question_type TEXT DEFAULT 'default';
ALTER TABLE public.game_rooms ADD COLUMN IF NOT EXISTS difficulty_label TEXT DEFAULT 'soft';