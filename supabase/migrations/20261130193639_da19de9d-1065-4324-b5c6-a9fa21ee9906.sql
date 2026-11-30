DROP TABLE IF EXISTS public.wcbn_investments;

CREATE TABLE public.wcbn_funds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 200),
  summary text CHECK (summary IS NULL OR length(summary) <= 300),
  description text CHECK (description IS NULL OR length(description) <= 5000),
  currency_code text NOT NULL DEFAULT 'XAF' CHECK (length(currency_code) = 3),
  target_amount numeric(18,2) CHECK (target_amount IS NULL OR target_amount > 0),
  min_investment numeric(18,2) NOT NULL DEFAULT 0 CHECK (min_investment >= 0),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','open','closed')),
  closes_on date,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX wcbn_funds_status_idx ON public.wcbn_funds(status);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.wcbn_funds TO authenticated;
GRANT ALL ON public.wcbn_funds TO service_role;
ALTER TABLE public.wcbn_funds ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Leadership manage funds" ON public.wcbn_funds FOR ALL TO authenticated
  USING (public.wcbn_has_permission(auth.uid(), 'finance.manage'))
  WITH CHECK (public.wcbn_has_permission(auth.uid(), 'finance.manage'));
CREATE POLICY "Members and finance viewers see funds" ON public.wcbn_funds FOR SELECT TO authenticated
  USING (
    public.wcbn_has_permission(auth.uid(), 'finance.view')
    OR (status IN ('open','closed') AND public.wcbn_my_member_id() IS NOT NULL)
  );

CREATE TRIGGER wcbn_funds_touch_updated_at BEFORE UPDATE ON public.wcbn_funds
  FOR EACH ROW EXECUTE FUNCTION public.wcbn_touch_updated_at();

CREATE TABLE public.wcbn_fund_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fund_id uuid NOT NULL REFERENCES public.wcbn_funds(id) ON DELETE RESTRICT,
  wcbn_member_id uuid NOT NULL REFERENCES public.wcbn_members(id) ON DELETE CASCADE,
  amount numeric(18,2) NOT NULL CHECK (amount > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','declined','cancelled')),
  member_note text CHECK (member_note IS NULL OR length(member_note) <= 1000),
  admin_note text CHECK (admin_note IS NULL OR length(admin_note) <= 1000),
  confirmed_at timestamptz,
  confirmed_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX wcbn_fund_subscriptions_fund_idx ON public.wcbn_fund_subscriptions(fund_id);
CREATE INDEX wcbn_fund_subscriptions_member_idx ON public.wcbn_fund_subscriptions(wcbn_member_id);

GRANT SELECT, UPDATE, DELETE ON public.wcbn_fund_subscriptions TO authenticated;
GRANT ALL ON public.wcbn_fund_subscriptions TO service_role;
ALTER TABLE public.wcbn_fund_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members view own fund subscriptions" ON public.wcbn_fund_subscriptions FOR SELECT TO authenticated
  USING (wcbn_member_id = public.wcbn_my_member_id() OR public.wcbn_has_permission(auth.uid(), 'finance.view'));
CREATE POLICY "Leadership update fund subscriptions" ON public.wcbn_fund_subscriptions FOR UPDATE TO authenticated
  USING (public.wcbn_has_permission(auth.uid(), 'finance.manage'))
  WITH CHECK (public.wcbn_has_permission(auth.uid(), 'finance.manage'));
CREATE POLICY "Leadership delete fund subscriptions" ON public.wcbn_fund_subscriptions FOR DELETE TO authenticated
  USING (public.wcbn_has_permission(auth.uid(), 'finance.manage'));

CREATE TRIGGER wcbn_fund_subscriptions_touch_updated_at BEFORE UPDATE ON public.wcbn_fund_subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.wcbn_touch_updated_at();

-- Investors subscribe only through this function: it enforces track, fund status and the minimum.
CREATE OR REPLACE FUNCTION public.wcbn_subscribe_to_fund(_fund_id uuid, _amount numeric, _note text DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _member uuid := public.wcbn_my_member_id();
  _fund public.wcbn_funds%ROWTYPE;
  _id uuid;
BEGIN
  IF _member IS NULL THEN RAISE EXCEPTION 'Only active WCBN members can invest in a fund.'; END IF;
  IF public.wcbn_member_track(_member) IS DISTINCT FROM 'investor' THEN
    RAISE EXCEPTION 'Only investors can invest in a fund.';
  END IF;
  SELECT * INTO _fund FROM public.wcbn_funds WHERE id = _fund_id;
  IF NOT FOUND OR _fund.status <> 'open' THEN RAISE EXCEPTION 'This fund is not open for investment.'; END IF;
  IF _fund.closes_on IS NOT NULL AND _fund.closes_on < CURRENT_DATE THEN
    RAISE EXCEPTION 'This fund is no longer open for investment.';
  END IF;
  IF _amount IS NULL OR _amount <= 0 THEN RAISE EXCEPTION 'Enter the amount you wish to invest.'; END IF;
  IF _amount < _fund.min_investment THEN
    RAISE EXCEPTION 'The minimum investment for this fund is % %.', _fund.min_investment, _fund.currency_code;
  END IF;
  INSERT INTO public.wcbn_fund_subscriptions (fund_id, wcbn_member_id, amount, member_note)
  VALUES (_fund_id, _member, _amount, NULLIF(btrim(left(coalesce(_note, ''), 1000)), ''))
  RETURNING id INTO _id;
  RETURN _id;
END;
$$;

-- An investor may withdraw a subscription only while leadership has not decided on it.
CREATE OR REPLACE FUNCTION public.wcbn_cancel_fund_subscription(_subscription_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.wcbn_fund_subscriptions
     SET status = 'cancelled'
   WHERE id = _subscription_id
     AND wcbn_member_id = public.wcbn_my_member_id()
     AND status = 'pending';
  IF NOT FOUND THEN RAISE EXCEPTION 'Only a pending subscription can be cancelled.'; END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.wcbn_subscribe_to_fund(uuid, numeric, text), public.wcbn_cancel_fund_subscription(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.wcbn_subscribe_to_fund(uuid, numeric, text), public.wcbn_cancel_fund_subscription(uuid) TO authenticated, service_role;