
CREATE TABLE public.resets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  manufacturer_id UUID NOT NULL REFERENCES public.manufacturers(id) ON DELETE CASCADE,
  model_name TEXT NOT NULL,
  reset_type TEXT NOT NULL DEFAULT '',
  instructions TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.resets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view resets" ON public.resets FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert resets" ON public.resets FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);
CREATE POLICY "Owner can update resets" ON public.resets FOR UPDATE TO authenticated USING (auth.uid() = created_by) WITH CHECK (auth.uid() = created_by);
CREATE POLICY "Admin can delete resets" ON public.resets FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
