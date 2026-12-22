BEGIN;
CREATE OR REPLACE FUNCTION private.my_internal_event_tickets() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',t.id,'reference',t.reference,'state',t.state,'checked_in_at',t.checked_in_at,'event_id',e.id,'title',e.title,'starts_at',e.start_date,'ends_at',e.end_date,'location',coalesce(nullif(e.public_location,''),e.location),'registration_state',CASE WHEN t.state='revoked' THEN 'cancelled' ELSE 'confirmed' END,'event_state',CASE WHEN p.state='cancelled' THEN 'cancelled' ELSE 'open' END,'internal',true) ORDER BY e.end_date DESC),'[]'::jsonb)
 FROM private.internal_event_tickets t JOIN public.events e ON e.id=t.event_id LEFT JOIN public.public_event_pages p ON p.event_id=e.id
 WHERE t.member_id=private.session_member_id()
$$;
REVOKE ALL ON FUNCTION private.my_internal_event_tickets() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION private.my_internal_event_tickets() TO authenticated;
COMMIT;
