BEGIN;
-- Only administrators link an existing, uniquely matched verified account.
-- A member row is not a login credential; never rebind an existing identity.
CREATE OR REPLACE FUNCTION private.link_member_account_internal(p_member_id uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE m public.members%ROWTYPE; matches uuid[]; existing uuid;
BEGIN
 SELECT * INTO m FROM public.members WHERE id=p_member_id AND is_active FOR UPDATE;
 IF NOT FOUND OR nullif(btrim(m.email),'') IS NULL THEN RETURN 'conflict'; END IF;
 IF (SELECT count(*) FROM public.members x WHERE lower(btrim(x.email))=lower(btrim(m.email)))<>1 THEN RETURN 'conflict'; END IF;
 SELECT array_agg(u.id) INTO matches FROM auth.users u WHERE lower(btrim(u.email))=lower(btrim(m.email)) AND u.email_confirmed_at IS NOT NULL
 AND nullif(to_jsonb(u)->>'deleted_at','') IS NULL AND coalesce((to_jsonb(u)->>'is_anonymous')::boolean,false)=false;
 IF coalesce(cardinality(matches),0)=0 THEN RETURN 'pending'; END IF;
 IF cardinality(matches)<>1 THEN RETURN 'conflict'; END IF;
 SELECT i.auth_user_id INTO existing FROM private.member_identities i WHERE i.member_id=m.id;
 IF FOUND THEN RETURN CASE WHEN existing=matches[1] THEN 'already_linked' ELSE 'conflict' END; END IF;
 IF EXISTS(SELECT 1 FROM private.member_identities i WHERE i.auth_user_id=matches[1]) THEN RETURN 'conflict'; END IF;
 INSERT INTO private.member_identities(auth_user_id,member_id) VALUES(matches[1],m.id);
 RETURN 'linked';
 EXCEPTION WHEN unique_violation THEN RETURN 'conflict';
END $$;
REVOKE ALL ON FUNCTION private.link_member_account_internal(uuid) FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.link_member_account(p_member_id uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE actor text; target text;
BEGIN
 actor:=private.session_member_role();
 SELECT system_role::text INTO target FROM public.members WHERE id=p_member_id AND is_active FOR UPDATE;
 IF auth.uid() IS NULL OR NOT coalesce(actor='Super Admin' OR (actor='Admin' AND target='User'),false) THEN RAISE EXCEPTION 'Member administrator required' USING ERRCODE='42501'; END IF;
 RETURN private.link_member_account_internal(p_member_id);
END $$;
REVOKE ALL ON FUNCTION public.link_member_account(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.link_member_account(uuid) TO authenticated;
CREATE OR REPLACE FUNCTION private.link_created_member_account() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF auth.uid() IS NOT NULL AND (private.session_member_role()='Super Admin' OR (private.session_member_role()='Admin' AND NEW.system_role::text='User')) THEN
  PERFORM private.link_member_account_internal(NEW.id);
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION private.link_created_member_account() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER link_created_member_account AFTER INSERT ON public.members FOR EACH ROW EXECUTE FUNCTION private.link_created_member_account();
-- Preserve server-side Super Admin guard, also disallow authenticated Admin
-- users creating other Admins. Bootstrap fixtures with no auth remain valid.
CREATE OR REPLACE FUNCTION public.guard_member_role_change() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog,public AS $$
BEGIN
 IF TG_OP='INSERT' THEN
  IF (NEW.system_role::text='Super Admin' OR (auth.uid() IS NOT NULL AND NEW.system_role::text='Admin')) AND public.current_member_role() IS DISTINCT FROM 'Super Admin' THEN RAISE EXCEPTION 'Only a Super Admin can create a privileged account' USING ERRCODE='42501'; END IF;
 ELSE
  IF NEW.system_role IS DISTINCT FROM OLD.system_role AND public.current_member_role() IS DISTINCT FROM 'Super Admin' THEN RAISE EXCEPTION 'Only a Super Admin can change system roles' USING ERRCODE='42501'; END IF;
 END IF;
 RETURN NEW;
END $$;
COMMIT;
