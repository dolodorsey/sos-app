-- REVIEW ONLY: execute in isolated S.O.S. staging and convert to a proper migration
-- after independent security QA. Do not apply to production from this file.
BEGIN;
CREATE OR REPLACE FUNCTION public.sos_provision_connected_civilian()
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  who uuid := auth.uid();
  verified_email text;
  verified_phone text;
  profile_id uuid;
BEGIN
  IF who IS NULL THEN RAISE EXCEPTION 'Authenticated S.O.S. customer required'; END IF;
  SELECT CASE WHEN email_confirmed_at IS NOT NULL THEN lower(nullif(btrim(email),'')) END,
         CASE WHEN phone_confirmed_at IS NOT NULL THEN nullif(regexp_replace(phone,'[^0-9]','','g'),'') END
    INTO verified_email, verified_phone FROM auth.users WHERE id=who AND deleted_at IS NULL AND NOT is_anonymous;
  IF verified_email IS NULL AND verified_phone IS NULL THEN RAISE EXCEPTION 'Verified contact required'; END IF;
  -- A single transaction lock protects this provisioning function from parallel calls.
  -- Verify uniqueness rules against ALL other profile writers in sandbox before release.
  PERFORM pg_advisory_xact_lock(hashtextextended('sos-connected-civilian-provisioning',0));
  SELECT id INTO profile_id FROM public.sos_users WHERE auth_id=who AND deleted_at IS NULL AND status='active';
  IF FOUND THEN RETURN profile_id; END IF;
  IF EXISTS (SELECT 1 FROM public.sos_users WHERE auth_id=who OR
     (verified_email IS NOT NULL AND lower(btrim(email))=verified_email) OR
     (verified_phone IS NOT NULL AND regexp_replace(phone,'[^0-9]','','g')=verified_phone)) THEN
     RAISE EXCEPTION 'Contact already belongs to an S.O.S. profile; use account recovery';
  END IF;
  INSERT INTO public.sos_users(auth_id,email,phone,role,referral_code)
    VALUES(who,verified_email,CASE WHEN verified_phone IS NOT NULL THEN '+'||verified_phone END,'citizen',lower(substring(md5(who::text) for 8)))
    RETURNING id INTO profile_id;
  RETURN profile_id;
END;
$$;
REVOKE ALL ON FUNCTION public.sos_provision_connected_civilian() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.sos_provision_connected_civilian() TO authenticated;
COMMIT;
