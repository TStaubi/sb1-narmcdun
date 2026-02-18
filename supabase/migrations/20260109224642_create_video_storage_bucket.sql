/*
  # Create Video Storage Bucket

  1. Storage Setup
    - Create a bucket for exercise videos
    - Set up appropriate policies for video access and upload

  2. Security
    - Authenticated therapists can upload videos
    - All authenticated users can view videos
    - Videos are publicly accessible once uploaded
*/

-- Create the storage bucket for exercise videos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'exercise-videos',
  'exercise-videos',
  true,
  104857600, -- 100MB limit
  ARRAY['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime']
)
ON CONFLICT (id) DO NOTHING;

-- Allow therapists to upload videos
CREATE POLICY "Therapists can upload videos"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'exercise-videos' AND
  (auth.jwt()->>'role' = 'therapist' OR 
   EXISTS (
     SELECT 1 FROM profiles 
     WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
   ))
);

-- Allow all authenticated users to view videos
CREATE POLICY "Authenticated users can view videos"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'exercise-videos');

-- Allow therapists to update their uploaded videos
CREATE POLICY "Therapists can update videos"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'exercise-videos' AND
  (auth.jwt()->>'role' = 'therapist' OR 
   EXISTS (
     SELECT 1 FROM profiles 
     WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
   ))
)
WITH CHECK (
  bucket_id = 'exercise-videos' AND
  (auth.jwt()->>'role' = 'therapist' OR 
   EXISTS (
     SELECT 1 FROM profiles 
     WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
   ))
);

-- Allow therapists to delete videos
CREATE POLICY "Therapists can delete videos"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'exercise-videos' AND
  (auth.jwt()->>'role' = 'therapist' OR 
   EXISTS (
     SELECT 1 FROM profiles 
     WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
   ))
);
