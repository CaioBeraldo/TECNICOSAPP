CREATE POLICY "Authenticated users can upload resets"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'resets');

CREATE POLICY "Authenticated users can read resets"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'resets');

CREATE POLICY "Admin can delete resets files"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'resets' AND public.has_role(auth.uid(), 'admin'::public.app_role));