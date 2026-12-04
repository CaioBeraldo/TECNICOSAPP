
CREATE TABLE public.manuals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  manufacturer_id uuid REFERENCES public.manufacturers(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  version text NOT NULL DEFAULT '',
  url text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id) DEFAULT NULL
);

ALTER TABLE public.manuals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view manuals" ON public.manuals FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert manuals" ON public.manuals FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);
CREATE POLICY "Owner can update manuals" ON public.manuals FOR UPDATE TO authenticated USING (auth.uid() = created_by) WITH CHECK (auth.uid() = created_by);
CREATE POLICY "Admin can delete manuals" ON public.manuals FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
