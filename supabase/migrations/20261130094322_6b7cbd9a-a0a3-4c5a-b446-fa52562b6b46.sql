ALTER TABLE public.wcbn_membership_categories DROP CONSTRAINT IF EXISTS wcbn_membership_categories_applicant_type_check;
ALTER TABLE public.wcbn_membership_categories ADD CONSTRAINT wcbn_membership_categories_applicant_type_check
  CHECK (applicant_type = ANY (ARRAY['business'::text, 'professional'::text, 'any'::text, 'mentor'::text]));

CREATE OR REPLACE FUNCTION public.wcbn_submit_mentor_application(_application_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE _member uuid; _status text; _data jsonb; _cat record;
BEGIN
  SELECT wm.id, a.status, a.applicant_data INTO _member, _status, _data
    FROM wcbn_applications a JOIN wcbn_members wm ON wm.id = a.wcbn_member_id
   WHERE a.id = _application_id AND wm.profile_id = auth.uid();
  IF _member IS NULL THEN RAISE EXCEPTION 'Application not found for this account'; END IF;
  IF _status NOT IN ('draft','awaiting_payment') THEN RAISE EXCEPTION 'This application has already been submitted'; END IF;

  SELECT * INTO _cat FROM wcbn_membership_categories
   WHERE id = NULLIF(_data->>'category_id','')::uuid AND is_active;
  IF _cat.id IS NULL THEN RAISE EXCEPTION 'Membership category is not available'; END IF;
  IF _cat.applicant_type <> 'mentor' THEN RAISE EXCEPTION 'This membership category requires payment of the membership fee'; END IF;

  -- Mentors pay no fee: drop any unpaid invoice left from a previously chosen paid category.
  DELETE FROM wcbn_invoices WHERE application_id = _application_id AND paid_amount = 0
    AND NOT EXISTS (SELECT 1 FROM wcbn_payments p WHERE p.invoice_id = wcbn_invoices.id);

  UPDATE wcbn_applications
     SET status = 'submitted', current_stage = 'applied', applicant_type = 'professional',
         submitted_at = COALESCE(submitted_at, now()), updated_at = now()
   WHERE id = _application_id;

  INSERT INTO wcbn_application_stages (application_id, stage_code, status, notes, completed_at)
  SELECT _application_id, 'applied', 'completed', 'Mentor application submitted — awaiting leadership validation', now()
  WHERE NOT EXISTS (SELECT 1 FROM wcbn_application_stages s WHERE s.application_id = _application_id AND s.stage_code = 'applied');

  -- The member stays an applicant until leadership validates the application.
  UPDATE wcbn_members
     SET category_id = _cat.id, category = _cat.name, member_type = 'professional',
         status = CASE WHEN status IN ('prospect','applicant') THEN 'applicant' ELSE status END, updated_at = now()
   WHERE id = _member;

  RETURN _application_id;
END $function$;

REVOKE ALL ON FUNCTION public.wcbn_submit_mentor_application(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.wcbn_submit_mentor_application(uuid) TO authenticated;