
-- Add file_url column to resets table
ALTER TABLE public.resets ADD COLUMN IF NOT EXISTS file_url text NOT NULL DEFAULT '';

-- Create storage bucket for resets
INSERT INTO storage.buckets (id, name, public) VALUES ('resets', 'resets', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload to resets bucket
CREATE POLICY "Authenticated users can upload resets files"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'resets');

-- Allow public read access
CREATE POLICY "Public read access for resets files"
ON storage.objects FOR SELECT
USING (bucket_id = 'resets');

-- Allow owners to delete their files
CREATE POLICY "Authenticated users can delete own resets files"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'resets');
