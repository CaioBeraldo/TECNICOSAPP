
CREATE TABLE public.boletins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  manufacturer text NOT NULL,
  model text NOT NULL,
  title text NOT NULL,
  notes text,
  file_url text NOT NULL,
  file_name text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.boletins TO authenticated;
GRANT ALL ON public.boletins TO service_role;

ALTER TABLE public.boletins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view boletins" ON public.boletins
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated can insert boletins" ON public.boletins
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Owner or admin can update boletins" ON public.boletins
  FOR UPDATE TO authenticated USING (auth.uid() = created_by OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Owner or admin can delete boletins" ON public.boletins
  FOR DELETE TO authenticated USING (auth.uid() = created_by OR public.has_role(auth.uid(), 'admin'));

-- Storage policies for boletins bucket
CREATE POLICY "Authenticated read boletins files" ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'boletins');

CREATE POLICY "Authenticated upload boletins files" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'boletins' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Owner or admin delete boletins files" ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'boletins' AND (auth.uid()::text = (storage.foldername(name))[1] OR public.has_role(auth.uid(), 'admin')));
