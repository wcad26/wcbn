DROP POLICY IF EXISTS "Members create own WCBN membership" ON public.wcbn_members;
CREATE POLICY "Members create own WCBN membership" ON public.wcbn_members
FOR INSERT TO authenticated
WITH CHECK (
  profile_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.members m
    WHERE m.id = wcbn_members.member_id
      AND m.profile_id = auth.uid()
      AND m.status IN ('active'::member_status, 'new'::member_status)
  )
);

CREATE OR REPLACE FUNCTION public.wcbn_create_onboarding_invoices(_application_id uuid, _category_id uuid, _cycle text, _method text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _member uuid; _status text; _region uuid; _currency text; _fees jsonb; _annual numeric;
  _n int; _amount numeric; _first uuid; _id uuid; _cat record; i int;
  _cover_start date; _cover_end date; _span int; _due date;
BEGIN
  IF _cycle NOT IN ('annual','semi_annual','quarterly') THEN RAISE EXCEPTION 'Invalid billing cycle'; END IF;
  IF _method NOT IN ('mobile_money','card','bank_transfer') THEN RAISE EXCEPTION 'Invalid payment method'; END IF;

  SELECT wm.id, a.status INTO _member, _status FROM wcbn_applications a JOIN wcbn_members wm ON wm.id = a.wcbn_member_id
   WHERE a.id = _application_id AND wm.profile_id = auth.uid();
  IF _member IS NULL THEN RAISE EXCEPTION 'Application not found for this account'; END IF;
  IF _status NOT IN ('draft','awaiting_payment') THEN RAISE EXCEPTION 'This application has already been completed'; END IF;

  SELECT * INTO _cat FROM wcbn_membership_categories WHERE id = _category_id AND is_active;
  IF _cat.id IS NULL THEN RAISE EXCEPTION 'Membership category is not available'; END IF;
  IF _cycle <> 'annual' AND NOT _cat.allow_installments THEN RAISE EXCEPTION 'Instalments are not available for this category'; END IF;

  SELECT COALESCE(m.region_id, p.region_id) INTO _region FROM profiles p LEFT JOIN members m ON m.profile_id = p.id WHERE p.id = auth.uid() LIMIT 1;
  SELECT currency_code INTO _currency FROM regions WHERE id = _region;
  _currency := COALESCE(_currency, 'XAF');
  _fees := COALESCE(_cat.fees, '{}'::jsonb);
  _annual := NULLIF(_fees->>_currency, '')::numeric;
  IF _annual IS NULL OR _annual <= 0 THEN
    -- No fee in the member's regional currency: bill the configured fee as it stands (never converted),
    -- so every member pays the same amount into the same account. Mirrors billingFee in src/lib/fees.ts.
    _annual := NULL;
    SELECT e.key, e.value::numeric INTO _currency, _annual
      FROM jsonb_each_text(_fees) e
     WHERE e.value ~ '^[0-9]+(\.[0-9]+)?$' AND e.value::numeric > 0
     ORDER BY CASE e.key WHEN 'XAF' THEN 0 WHEN 'USD' THEN 1 WHEN 'EUR' THEN 2 ELSE 3 END, e.key COLLATE "C"
     LIMIT 1;
  END IF;
  IF _annual IS NULL OR _annual <= 0 THEN RAISE EXCEPTION 'No fee is configured for this membership category'; END IF;

  _n := CASE _cycle WHEN 'annual' THEN 1 WHEN 'semi_annual' THEN 2 ELSE 4 END;
  _amount := round(_annual / _n, CASE WHEN _currency = 'XAF' THEN 0 ELSE 2 END);

  -- Replace any previous unpaid onboarding schedule for this application.
  DELETE FROM wcbn_invoices WHERE application_id = _application_id AND paid_amount = 0
    AND NOT EXISTS (SELECT 1 FROM wcbn_payments p WHERE p.invoice_id = wcbn_invoices.id);

  -- The fee covers the financial year; instalments are spread evenly from today to the end of that cover.
  SELECT c.period_start, c.period_end INTO _cover_start, _cover_end FROM wcbn_fee_cover_period(current_date) c;
  _span := (_cover_end - current_date) + 1;
  FOR i IN 1.._n LOOP
    _due := current_date + ((i - 1) * _span / _n);
    INSERT INTO wcbn_invoices (wcbn_member_id, amount, currency_code, due_date, period_start, period_end, status,
      category_id, billing_cycle, installment_number, installments_total, payment_method, application_id)
    VALUES (_member, _amount, _currency, _due,
      CASE WHEN i = 1 THEN _cover_start ELSE _due END,
      CASE WHEN i = _n THEN _cover_end ELSE current_date + (i * _span / _n) - 1 END,
      CASE WHEN i = 1 THEN 'issued' ELSE 'scheduled' END,
      _category_id, _cycle, i, _n, _method, _application_id)
    RETURNING id INTO _id;
    IF i = 1 THEN _first := _id; END IF;
  END LOOP;

  UPDATE wcbn_applications SET applicant_data = applicant_data || jsonb_build_object('category_id', _category_id, 'billing_cycle', _cycle, 'payment_method', _method),
    status = CASE WHEN _method = 'bank_transfer' THEN 'awaiting_payment' ELSE status END, updated_at = now() WHERE id = _application_id;
  UPDATE wcbn_members SET category_id = _category_id, category = _cat.name, updated_at = now() WHERE id = _member;
  RETURN _first;
END $function$;