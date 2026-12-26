ALTER TABLE public.app_settings
  ADD COLUMN ai_mode TEXT NOT NULL DEFAULT 'auto';

ALTER TABLE public.app_settings
  ADD CONSTRAINT app_settings_ai_mode_check
  CHECK (ai_mode IN ('auto', 'gemini', 'lovable'));

COMMENT ON COLUMN public.app_settings.ai_mode IS 'AI routing: auto tries Gemini then Lovable; gemini or lovable force one provider without fallback.';