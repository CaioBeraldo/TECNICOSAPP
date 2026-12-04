
-- Make manuals bucket private
UPDATE storage.buckets SET public = false WHERE id = 'manuals';

-- Make resets bucket private
UPDATE storage.buckets SET public = false WHERE id = 'resets';
