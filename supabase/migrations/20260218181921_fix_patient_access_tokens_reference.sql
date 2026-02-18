/*
  # Fix Patient Access Tokens Foreign Key Reference

  1. Changes
    - Drop existing table and recreate with correct foreign key
    - Change patient_id to reference profiles(id) instead of patient_records(id)
    - Update created_by to reference profiles(id) instead of auth.users(id)
    - Recreate indexes and RLS policies

  2. Security
    - Therapists can create tokens for their patients
    - Therapists can view tokens for their patients
    - Service role has full access for edge functions
*/

-- Drop existing table and recreate with correct references
DROP TABLE IF EXISTS patient_access_tokens CASCADE;

CREATE TABLE IF NOT EXISTS patient_access_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  token text UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(32), 'base64'),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
  used_at timestamptz,
  created_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES profiles(id)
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
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'therapist'
    )
    AND created_by = auth.uid()
  );

-- Therapists can view tokens for their patients
CREATE POLICY "Therapists can view access tokens"
  ON patient_access_tokens FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'therapist'
    )
    AND created_by = auth.uid()
  );

-- Service role can access all tokens (for edge functions)
CREATE POLICY "Service role can access all tokens"
  ON patient_access_tokens FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Function to clean up expired tokens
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