/*
  # Fix All Therapist RLS Policies

  1. Problem
    - All therapist RLS policies depend on JWT app_metadata which requires re-authentication
    - Therapists cannot perform actions immediately after their role is assigned

  2. Solution
    - Update all therapist RLS policies to check BOTH JWT app_metadata AND profiles table
    - This allows immediate access without requiring logout/login

  3. Changes
    - Update all policies that check for therapist role
    - Policies affected: profiles, appointments, exercises, patient_records, patient_setup_tokens
*/

-- Helper function to check if current user is therapist
CREATE OR REPLACE FUNCTION is_therapist()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
    OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role = 'therapist'
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Update profiles policies
DROP POLICY IF EXISTS "Therapists can create profiles" ON profiles;
CREATE POLICY "Therapists can create profiles"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (is_therapist());

-- Update appointments policies
DROP POLICY IF EXISTS "Therapists can view all appointments" ON appointments;
CREATE POLICY "Therapists can view all appointments"
  ON appointments FOR SELECT
  TO authenticated
  USING (is_therapist());

DROP POLICY IF EXISTS "Therapists can create appointments" ON appointments;
CREATE POLICY "Therapists can create appointments"
  ON appointments FOR INSERT
  TO authenticated
  WITH CHECK (is_therapist());

DROP POLICY IF EXISTS "Therapists can update appointments" ON appointments;
CREATE POLICY "Therapists can update appointments"
  ON appointments FOR UPDATE
  TO authenticated
  USING (is_therapist())
  WITH CHECK (is_therapist());

DROP POLICY IF EXISTS "Therapists can delete appointments" ON appointments;
CREATE POLICY "Therapists can delete appointments"
  ON appointments FOR DELETE
  TO authenticated
  USING (is_therapist());

-- Update exercises policies
DROP POLICY IF EXISTS "Therapists can view all exercises" ON exercises;
CREATE POLICY "Therapists can view all exercises"
  ON exercises FOR SELECT
  TO authenticated
  USING (is_therapist());

DROP POLICY IF EXISTS "Therapists can create exercises" ON exercises;
CREATE POLICY "Therapists can create exercises"
  ON exercises FOR INSERT
  TO authenticated
  WITH CHECK (is_therapist());

DROP POLICY IF EXISTS "Therapists can update exercises" ON exercises;
CREATE POLICY "Therapists can update exercises"
  ON exercises FOR UPDATE
  TO authenticated
  USING (is_therapist())
  WITH CHECK (is_therapist());

DROP POLICY IF EXISTS "Therapists can delete exercises" ON exercises;
CREATE POLICY "Therapists can delete exercises"
  ON exercises FOR DELETE
  TO authenticated
  USING (is_therapist());

-- Update patient_records policies
DROP POLICY IF EXISTS "Therapists can view all patient records" ON patient_records;
CREATE POLICY "Therapists can view all patient records"
  ON patient_records FOR SELECT
  TO authenticated
  USING (is_therapist());

DROP POLICY IF EXISTS "Therapists can create patient records" ON patient_records;
CREATE POLICY "Therapists can create patient records"
  ON patient_records FOR INSERT
  TO authenticated
  WITH CHECK (is_therapist());

DROP POLICY IF EXISTS "Therapists can update patient records" ON patient_records;
CREATE POLICY "Therapists can update patient records"
  ON patient_records FOR UPDATE
  TO authenticated
  USING (is_therapist())
  WITH CHECK (is_therapist());

DROP POLICY IF EXISTS "Therapists can delete patient records" ON patient_records;
CREATE POLICY "Therapists can delete patient records"
  ON patient_records FOR DELETE
  TO authenticated
  USING (is_therapist());

-- Update patient_setup_tokens policies
DROP POLICY IF EXISTS "Therapists can create setup tokens" ON patient_setup_tokens;
CREATE POLICY "Therapists can create setup tokens"
  ON patient_setup_tokens FOR INSERT
  TO authenticated
  WITH CHECK (is_therapist());

DROP POLICY IF EXISTS "Therapists can view setup tokens" ON patient_setup_tokens;
CREATE POLICY "Therapists can view setup tokens"
  ON patient_setup_tokens FOR SELECT
  TO authenticated
  USING (is_therapist());