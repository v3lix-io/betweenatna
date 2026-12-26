CREATE TABLE public.room_confessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.game_rooms(id) ON DELETE CASCADE,
  author_player_id integer NOT NULL,
  about_player_id integer NOT NULL,
  question_text text NOT NULL DEFAULT '',
  answer_text text,
  status text NOT NULL DEFAULT 'pending',
  is_fake boolean NOT NULL DEFAULT false,
  used_in_round integer,
  callback_text text,
  guess text,
  guess_correct boolean,
  revealed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.room_confessions TO service_role;
ALTER TABLE public.room_confessions ENABLE ROW LEVEL SECURITY;
CREATE INDEX room_confessions_room_idx ON public.room_confessions (room_id, author_player_id);
COMMENT ON TABLE public.room_confessions IS 'Secret confessions; only the game server reads/writes them so authors stay hidden until the final reveal.';