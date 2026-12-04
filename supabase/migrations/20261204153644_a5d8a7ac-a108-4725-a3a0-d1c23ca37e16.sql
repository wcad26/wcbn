CREATE POLICY "WCBN finance read payment proofs"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'wcbn-documents'
  AND (storage.foldername(name))[2] = 'payments'
  AND public.wcbn_has_permission(auth.uid(), 'finance.view')
);

CREATE INDEX IF NOT EXISTS wcbn_payments_invoice_id_idx ON public.wcbn_payments (invoice_id);