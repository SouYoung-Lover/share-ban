-- Create storage bucket for dispute evidence (images/videos)
INSERT INTO storage.buckets (id, name, public)
VALUES ('dispute-evidence', 'dispute-evidence', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload evidence
CREATE POLICY "Users can upload dispute evidence"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'dispute-evidence');

-- Allow anyone to view dispute evidence (public bucket)
CREATE POLICY "Anyone can view dispute evidence"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'dispute-evidence');

-- Allow users to update their own evidence files
CREATE POLICY "Users can update own dispute evidence"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'dispute-evidence' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'dispute-evidence');

-- RLS policy: allow buyer to update their own dispute's evidence_urls
CREATE POLICY "Buyers can update own dispute evidence_urls"
ON disputes FOR UPDATE
TO authenticated
USING (buyer_id = auth.uid())
WITH CHECK (buyer_id = auth.uid());
