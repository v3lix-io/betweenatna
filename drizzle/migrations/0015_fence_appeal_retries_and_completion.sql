CREATE OR REPLACE FUNCTION public.guard_serial_objection() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE r public.game_rooms;
BEGIN
 SELECT * INTO r FROM public.game_rooms WHERE id=NEW.room_id FOR UPDATE;
 IF r.id IS NULL OR r.phase <> 'round-result' OR r.current_round <> NEW.round_number OR r.created_at < now()-interval '24 hours' THEN RAISE EXCEPTION 'Room not accepting appeals'; END IF;
 IF TG_OP='UPDATE' AND NEW.status='done' AND OLD.processing_at IS NOT NULL AND OLD.processing_at+interval '45 seconds'<=now() THEN RAISE EXCEPTION 'Appeal lease expired'; END IF;
 IF NEW.status='writing' AND EXISTS(SELECT 1 FROM public.room_objections o WHERE o.room_id=NEW.room_id AND o.id<>NEW.id AND o.round_number=NEW.round_number AND o.status='writing' AND ((o.processing_at IS NULL AND o.created_at+interval '64 seconds'>now()) OR (o.processing_at IS NOT NULL AND o.processing_at+interval '45 seconds'>now()))) THEN RAISE EXCEPTION 'Another appeal is active'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_serial_objection_updates BEFORE UPDATE ON public.room_objections FOR EACH ROW EXECUTE FUNCTION public.guard_serial_objection();