ALTER POLICY "Members create own WCBN membership" ON public.wcbn_members
WITH CHECK (
  profile_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.members m
    WHERE m.id = wcbn_members.member_id
      AND m.profile_id = auth.uid()
  )
);