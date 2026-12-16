BEGIN;
-- Review candidate: keep existing publication status and capacity, do not open unpublished events.
ALTER TABLE public.events ADD COLUMN registration_capacity integer CHECK(registration_capacity BETWEEN 1 AND 100000);
ALTER TABLE public.events ADD COLUMN registration_open boolean NOT NULL DEFAULT false;
UPDATE public.events e SET registration_capacity=p.capacity,registration_open=(p.state='open')
 FROM public.public_event_pages p WHERE p.event_id=e.id;
ALTER TABLE public.events ALTER COLUMN registration_open SET DEFAULT true;
ALTER TABLE public.public_event_pages ALTER COLUMN capacity DROP NOT NULL;
-- NULL is unlimited in the existing locked registration capacity comparison.
-- The page remains draft/cancelled unless an explicit publication action takes place.
CREATE FUNCTION private.sync_event_registration_settings() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $$
BEGIN
 UPDATE public.public_event_pages p
 SET title=NEW.title,starts_at=NEW.start_date,ends_at=NEW.end_date,
     registration_closes_at=NEW.end_date,capacity=NEW.registration_capacity,
     state=CASE WHEN p.state IN ('draft','cancelled') THEN p.state
                WHEN NEW.registration_open AND NEW.end_date>statement_timestamp() THEN 'open'
                ELSE 'closed' END
 WHERE p.event_id=NEW.id;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION private.sync_event_registration_settings() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER sync_event_registration_settings
 AFTER UPDATE OF title,start_date,end_date,registration_capacity,registration_open ON public.events
 FOR EACH ROW EXECUTE FUNCTION private.sync_event_registration_settings();
COMMIT;
