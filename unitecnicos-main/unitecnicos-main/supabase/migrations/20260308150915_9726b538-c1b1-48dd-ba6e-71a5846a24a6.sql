
-- Create storage bucket for driver files
INSERT INTO storage.buckets (id, name, public) VALUES ('drivers', 'drivers', false)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload driver files
CREATE POLICY "Authenticated users can upload drivers"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'drivers');

-- Allow authenticated users to read driver files
CREATE POLICY "Authenticated users can read drivers"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'drivers');

-- Allow admin to delete driver files
CREATE POLICY "Admin can delete driver files"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'drivers' AND public.has_role(auth.uid(), 'admin'));

-- Add driver_file_path column to drivers table
ALTER TABLE public.drivers ADD COLUMN IF NOT EXISTS driver_file_path text DEFAULT '';
