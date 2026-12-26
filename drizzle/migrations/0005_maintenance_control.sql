CREATE TABLE public.app_settings (
 key text PRIMARY KEY,
 manual_maintenance boolean NOT NULL DEFAULT false,
 ai_unavailable boolean NOT NULL DEFAULT false,
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.app_settings TO service_role;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.maintenance_attempts (
 identifier text PRIMARY KEY,
 attempts integer NOT NULL DEFAULT 0,
 window_start timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.maintenance_attempts TO service_role;
ALTER TABLE public.maintenance_attempts ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.consume_maintenance_attempt(identifier_input text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
 DELETE FROM public.maintenance_attempts WHERE window_start < now() - interval '1 day';
 INSERT INTO public.maintenance_attempts(identifier, attempts) VALUES(identifier_input, 1)
 ON CONFLICT(identifier) DO UPDATE SET
 attempts = CASE WHEN maintenance_attempts.window_start < now() - interval '15 minutes' THEN 1 ELSE maintenance_attempts.attempts + 1 END,
 window_start = CASE WHEN maintenance_attempts.window_start < now() - interval '15 minutes' THEN now() ELSE maintenance_attempts.window_start END
 RETURNING attempts INTO n;
 RETURN n <= 30;
END; $$;
REVOKE ALL ON FUNCTION public.consume_maintenance_attempt(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_maintenance_attempt(text) TO service_role;