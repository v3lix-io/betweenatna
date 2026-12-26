CREATE TABLE public.secret_tips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_code text NOT NULL,
  player_number int NOT NULL CHECK (player_number IN (1,2)),
  tip text NOT NULL CHECK (char_length(tip) BETWEEN 2 AND 300),
  used boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (room_code, player_number)
);
GRANT ALL ON public.secret_tips TO service_role;
ALTER TABLE public.secret_tips ENABLE ROW LEVEL SECURITY;