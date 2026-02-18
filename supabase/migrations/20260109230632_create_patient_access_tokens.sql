/*
  # Create Patient Access Tokens for Passwordless Login

  1. New Tables
    - `patient_access_tokens`
      - `id` (uuid, primary key) - Unique token identifier
      - `patient_id` (uuid) - Reference to patient_records
      - `token` (text, unique) - The secure access token
      - `expires_at` (timestamptz) - Token expiration time
      - `used_at` (timestamptz, nullable) - When token was used
      - `created_at` (timestamptz) - When token was created
      - `created_by` (uuid) - Therapist who created the token

  2. Security
    - Enable RLS on `patient_access_tokens` table
    - Therapists can create tokens for their patients
    - Tokens can be read by therapists for their patients
    - Public access for validation (handled by edge function)

  3. Notes
    - Tokens are valid for 30 days by default
    - Tokens can be single-use or multi-use (controlled by used_at)
    - Old tokens are automatically cleaned up
*/

-- Create patient_access_tokens table
CREATE TABLE IF NOT EXISTS patient_access_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES patient_records(id) ON DELETE CASCADE,
  token text UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(32), 'base64'),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
  used_at timestamptz,
  created_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Create indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_patient_access_tokens_token ON patient_access_tokens(token);
CREATE INDEX IF NOT EXISTS idx_patient_access_tokens_patient ON patient_access_tokens(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_access_tokens_expires ON patient_access_tokens(expires_at);

-- Enable RLS
ALTER TABLE patient_access_tokens ENABLE ROW LEVEL SECURITY;

-- Therapists can create tokens for their patients
CREATE POLICY "Therapists can create access tokens"
  ON patient_access_tokens FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM patient_records pr
      WHERE pr.id = patient_id
      AND pr.therapist_id = auth.uid()
    )
  );

-- Therapists can view tokens for their patients
CREATE POLICY "Therapists can view access tokens"
  ON patient_access_tokens FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM patient_records pr
      WHERE pr.id = patient_access_tokens.patient_id
      AND pr.therapist_id = auth.uid()
    )
  );

-- Function to clean up expired tokens (run periodically)
CREATE OR REPLACE FUNCTION cleanup_expired_tokens()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  DELETE FROM patient_access_tokens
  WHERE expires_at < now() - interval '7 days';
END;
$$;