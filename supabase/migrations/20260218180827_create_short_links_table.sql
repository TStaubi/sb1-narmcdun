/*
  # Create Short Links Table

  1. New Tables
    - `short_links`
      - `id` (text, primary key) - Short unique identifier (6 characters)
      - `target_url` (text, not null) - The full URL to redirect to
      - `created_at` (timestamptz) - When the link was created
      - `expires_at` (timestamptz) - When the link expires
      - `patient_id` (uuid, foreign key) - Reference to patient profile
      - `therapist_id` (uuid, foreign key) - Reference to therapist who created it
      - `used_count` (integer) - Track how many times link was used

  2. Security
    - Enable RLS on `short_links` table
    - Add policy for therapists to create short links
    - Add policy for service role to read links (for edge function)

  3. Indexes
    - Add index on patient_id for faster lookups
    - Add index on expires_at for cleanup queries
*/

CREATE TABLE IF NOT EXISTS short_links (
  id text PRIMARY KEY,
  target_url text NOT NULL,
  created_at timestamptz DEFAULT now(),
  expires_at timestamptz NOT NULL,
  patient_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  therapist_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  used_count integer DEFAULT 0
);

-- Add indexes
CREATE INDEX IF NOT EXISTS idx_short_links_patient_id ON short_links(patient_id);
CREATE INDEX IF NOT EXISTS idx_short_links_expires_at ON short_links(expires_at);

-- Enable RLS
ALTER TABLE short_links ENABLE ROW LEVEL SECURITY;

-- Therapists can create and view short links for their patients
CREATE POLICY "Therapists can create short links"
  ON short_links FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT raw_app_meta_data->>'role' FROM auth.users WHERE id = auth.uid()) = 'therapist'
    AND therapist_id = auth.uid()
  );

CREATE POLICY "Therapists can view their short links"
  ON short_links FOR SELECT
  TO authenticated
  USING (
    (SELECT raw_app_meta_data->>'role' FROM auth.users WHERE id = auth.uid()) = 'therapist'
    AND therapist_id = auth.uid()
  );

-- Service role can read all short links (for edge function)
CREATE POLICY "Service role can read short links"
  ON short_links FOR SELECT
  TO service_role
  USING (true);