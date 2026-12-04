
-- Create print_tests table
CREATE TABLE public.print_tests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  manufacturer_id uuid NOT NULL REFERENCES public.manufacturers(id) ON DELETE CASCADE,
  name text NOT NULL,
  file_path text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.print_tests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view print_tests" ON public.print_tests FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert print_tests" ON public.print_tests FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);
CREATE POLICY "Owner can update print_tests" ON public.print_tests FOR UPDATE TO authenticated USING (auth.uid() = created_by) WITH CHECK (auth.uid() = created_by);
CREATE POLICY "Admin can delete print_tests" ON public.print_tests FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

-- Create storage bucket for print tests (private)
INSERT INTO storage.buckets (id, name, public) VALUES ('print-tests', 'print-tests', false);

-- Storage policies
CREATE POLICY "Authenticated upload print-tests" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'print-tests');
CREATE POLICY "Authenticated view print-tests" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'print-tests');
CREATE POLICY "Admin delete print-tests" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'print-tests' AND has_role(auth.uid(), 'admin'::app_role));
