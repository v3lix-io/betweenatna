CREATE TABLE public.room_cheats (room_id uuid PRIMARY KEY REFERENCES public.game_rooms(id) ON DELETE CASCADE, player_number smallint NOT NULL CHECK(player_number IN (1,2)));
GRANT ALL ON public.room_cheats TO service_role;
REVOKE ALL ON public.room_cheats FROM anon, authenticated;
ALTER TABLE public.room_cheats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_objections ADD COLUMN processing_at timestamptz;
CREATE FUNCTION public.guard_serial_objection() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE r public.game_rooms;
BEGIN
 SELECT * INTO r FROM public.game_rooms WHERE id=NEW.room_id FOR UPDATE;
 IF r.id IS NULL OR r.phase <> 'round-result' OR r.current_round <> NEW.round_number OR r.created_at < now()-interval '24 hours' THEN RAISE EXCEPTION 'Room not accepting appeals'; END IF;
 IF EXISTS(SELECT 1 FROM public.room_objections o WHERE o.room_id=NEW.room_id AND o.round_number=NEW.round_number AND o.status='writing' AND ((o.processing_at IS NULL AND o.created_at+interval '64 seconds'>now()) OR (o.processing_at IS NOT NULL AND o.processing_at+interval '45 seconds'>now()))) THEN RAISE EXCEPTION 'Another appeal is active'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_serial_objection BEFORE INSERT ON public.room_objections FOR EACH ROW EXECUTE FUNCTION public.guard_serial_objection();
CREATE FUNCTION public.clear_room_cheat_on_restart() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN IF NEW.phase='waiting' AND OLD.phase<>'waiting' THEN DELETE FROM public.room_cheats WHERE room_id=NEW.id; END IF; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.clear_room_cheat_on_restart() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER clear_room_cheat_on_restart AFTER UPDATE OF phase ON public.game_rooms FOR EACH ROW EXECUTE FUNCTION public.clear_room_cheat_on_restart();