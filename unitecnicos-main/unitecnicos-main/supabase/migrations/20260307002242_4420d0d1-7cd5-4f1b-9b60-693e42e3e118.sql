
-- Create storage bucket for manual files
INSERT INTO storage.buckets (id, name, public) VALUES ('manuals', 'manuals', true);

-- Allow authenticated users to upload files
CREATE POLICY "Authenticated users can upload manuals"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'manuals');

-- Allow anyone to view/download manual files
CREATE POLICY "Anyone can view manuals"
ON storage.objects FOR SELECT
USING (bucket_id = 'manuals');

-- Allow admins to delete manual files
CREATE POLICY "Admins can delete manual files"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'manuals' AND public.has_role(auth.uid(), 'admin'));
