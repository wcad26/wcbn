-- Financial-year cover for a fee paid on a given date (single source of the year-end cutoff month).
CREATE OR REPLACE FUNCTION public.wcbn_fee_cover_period(_on date DEFAULT current_date)
RETURNS TABLE(period_start date, period_end date)
LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $$
  SELECT CASE WHEN extract(month FROM _on) >= 11 THEN _on ELSE make_date(extract(year FROM _on)::int, 1, 1) END,
         make_date(extract(year FROM _on)::int + CASE WHEN extract(month FROM _on) >= 11 THEN 1 ELSE 0 END, 12, 31);
$$;

-- Short sequential invoice numbers: WCBN-INV-<YY>-<n>, assigned on every insert.
CREATE OR REPLACE FUNCTION public.wcbn_assign_invoice_number()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE _prefix text := 'WCBN-INV-' || to_char(now(), 'YY') || '-'; _next int;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('wcbn_invoice_number'));
  SELECT COALESCE(max(substr(invoice_number, length(_prefix) + 1)::int), 0) + 1 INTO _next
    FROM wcbn_invoices WHERE invoice_number ~ ('^' || _prefix || '[0-9]+$');
  NEW.invoice_number := _prefix || _next;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.wcbn_assign_invoice_number() FROM PUBLIC, anon, authenticated;

ALTER TABLE public.wcbn_invoices ALTER COLUMN invoice_number SET DEFAULT '';
DROP TRIGGER IF EXISTS wcbn_invoices_number ON public.wcbn_invoices;
CREATE TRIGGER wcbn_invoices_number BEFORE INSERT ON public.wcbn_invoices
  FOR EACH ROW EXECUTE FUNCTION public.wcbn_assign_invoice_number();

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
  _fees := _cat.fees;
  _annual := NULLIF(_fees->>_currency, '')::numeric;
  IF _annual IS NULL THEN
    -- Convert from any configured currency using active WCA exchange rates.
    SELECT (_fees->>er.base_code)::numeric * COALESCE(er.mid, er.ask) INTO _annual FROM exchange_rates er
     WHERE er.is_active AND er.quote_code = _currency AND _fees ? er.base_code ORDER BY effective_at DESC LIMIT 1;
    IF _annual IS NULL THEN
      SELECT (_fees->>er.quote_code)::numeric / NULLIF(COALESCE(er.mid, er.ask),0) INTO _annual FROM exchange_rates er
       WHERE er.is_active AND er.base_code = _currency AND _fees ? er.quote_code ORDER BY effective_at DESC LIMIT 1;
    END IF;
  END IF;
  IF _annual IS NULL OR _annual <= 0 THEN RAISE EXCEPTION 'No fee is configured for your regional currency (%)', _currency; END IF;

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

CREATE OR REPLACE FUNCTION public.wcbn_confirm_payment(_invoice_id uuid, _method text, _provider text, _reference text, _amount numeric DEFAULT NULL::numeric)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE _inv record; _app record; _profile uuid; _payment uuid;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT wcbn_has_permission(auth.uid(), 'finance.manage') THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT * INTO _inv FROM wcbn_invoices WHERE id = _invoice_id FOR UPDATE;
  IF _inv.id IS NULL THEN RAISE EXCEPTION 'Invoice not found'; END IF;
  SELECT profile_id INTO _profile FROM wcbn_members WHERE id = _inv.wcbn_member_id;

  SELECT id INTO _payment FROM wcbn_payments WHERE invoice_id = _invoice_id AND status = 'pending' ORDER BY created_at DESC LIMIT 1;
  IF _payment IS NOT NULL THEN
    UPDATE wcbn_payments SET status = 'confirmed', verified_at = now(), verified_by = auth.uid(), paid_at = COALESCE(paid_at, now()),
      reference = COALESCE(_reference, reference), provider = COALESCE(_provider, provider) WHERE id = _payment;
  ELSIF NOT EXISTS (SELECT 1 FROM wcbn_payments WHERE invoice_id = _invoice_id AND status = 'confirmed' AND reference = _reference) THEN
    INSERT INTO wcbn_payments (invoice_id, amount, currency_code, method, provider, reference, status, submitted_by, paid_at, verified_at, verified_by)
    VALUES (_invoice_id, COALESCE(_amount, _inv.amount), _inv.currency_code, _method, _provider, _reference, 'confirmed', _profile, now(), now(), auth.uid())
    RETURNING id INTO _payment;
  END IF;

  UPDATE wcbn_invoices SET paid_amount = amount, status = 'paid', payment_method = _method, updated_at = now() WHERE id = _invoice_id;

  IF _inv.application_id IS NOT NULL THEN
    SELECT * INTO _app FROM wcbn_applications WHERE id = _inv.application_id;
    UPDATE wcbn_applications SET status = 'approved', current_stage = 'inducted', submitted_at = COALESCE(submitted_at, now()),
      decided_at = now(), decision_reason = 'Activated on payment of membership fee', updated_at = now() WHERE id = _app.id;
    INSERT INTO wcbn_application_stages (application_id, stage_code, status, notes, completed_at)
      SELECT _app.id, 'inducted', 'completed', 'Membership fee paid — member activated', now()
      WHERE NOT EXISTS (SELECT 1 FROM wcbn_application_stages WHERE application_id = _app.id AND stage_code = 'inducted');
    -- Renewal falls due the day after the financial-year cover of this application's invoices ends.
    UPDATE wcbn_members SET status = 'active', member_type = _app.applicant_type, inducted_at = COALESCE(inducted_at, now()),
      next_review_date = COALESCE((SELECT max(period_end) + 1 FROM wcbn_invoices WHERE application_id = _inv.application_id),
                                  (current_date + interval '1 year')::date),
      updated_at = now() WHERE id = _inv.wcbn_member_id;
  END IF;
  RETURN _payment;
END $function$;