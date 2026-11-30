CREATE TABLE public.wcbn_investments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wcbn_member_id uuid NOT NULL REFERENCES public.wcbn_members(id) ON DELETE CASCADE,
  fund_name text NOT NULL CHECK (length(btrim(fund_name)) BETWEEN 1 AND 200),
  fund_manager text CHECK (fund_manager IS NULL OR length(fund_manager) <= 200),
  amount numeric(18,2) NOT NULL CHECK (amount > 0),
  currency_code text NOT NULL DEFAULT 'XAF' CHECK (length(currency_code) BETWEEN 3 AND 5),
  invested_on date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','exited')),
  notes text CHECK (notes IS NULL OR length(notes) <= 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX wcbn_investments_member_idx ON public.wcbn_investments(wcbn_member_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.wcbn_investments TO authenticated;
GRANT ALL ON public.wcbn_investments TO service_role;

ALTER TABLE public.wcbn_investments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members view own investments" ON public.wcbn_investments FOR SELECT TO authenticated
  USING (wcbn_member_id = public.wcbn_my_member_id() OR public.wcbn_has_permission(auth.uid(), 'members.view'));
CREATE POLICY "Members add own investments" ON public.wcbn_investments FOR INSERT TO authenticated
  WITH CHECK (wcbn_member_id = public.wcbn_my_member_id());
CREATE POLICY "Members edit own investments" ON public.wcbn_investments FOR UPDATE TO authenticated
  USING (wcbn_member_id = public.wcbn_my_member_id()) WITH CHECK (wcbn_member_id = public.wcbn_my_member_id());
CREATE POLICY "Members delete own investments" ON public.wcbn_investments FOR DELETE TO authenticated
  USING (wcbn_member_id = public.wcbn_my_member_id());

CREATE TRIGGER wcbn_investments_touch_updated_at
  BEFORE UPDATE ON public.wcbn_investments
  FOR EACH ROW EXECUTE FUNCTION public.wcbn_touch_updated_at();