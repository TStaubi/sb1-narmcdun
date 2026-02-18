/*
  # Patient Setup Tokens

  1. New Tables
    - `patient_setup_tokens`
      - `id` (uuid, primary key)
      - `patient_id` (uuid, references profiles.id)
      - `token` (text, unique) - secure random token for one-time setup
      - `used` (boolean) - whether the token has been used
      - `expires_at` (timestamptz) - token expiration time (24 hours)
      - `created_at` (timestamptz)
  
  2. Security
    - Enable RLS on `patient_setup_tokens` table
    - Only authenticated therapists can create tokens
    - Tokens can be read without authentication (needed for setup flow)
  
  3. Changes
    - Patients will no longer need a password when created by therapist
    - Instead, a setup token is generated and sent to the patient
    - Patient uses the token link to set their own password
*/

CREATE TABLE IF NOT EXISTS patient_setup_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  token text UNIQUE NOT NULL,
  used boolean DEFAULT false,
  expires_at timestamptz NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE patient_setup_tokens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Therapists can create setup tokens"
  ON patient_setup_tokens
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'therapist'
    )
  );

CREATE POLICY "Anyone can read valid tokens"
  ON patient_setup_tokens
  FOR SELECT
  USING (true);

CREATE POLICY "System can mark tokens as used"
  ON patient_setup_tokens
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- Create index for faster token lookups
CREATE INDEX IF NOT EXISTS idx_patient_setup_tokens_token ON patient_setup_tokens(token);
CREATE INDEX IF NOT EXISTS idx_patient_setup_tokens_patient_id ON patient_setup_tokens(patient_id);