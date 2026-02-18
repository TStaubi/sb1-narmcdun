/*
  # Fix RLS Infinite Recursion by Reverting to JWT-Only Checks

  1. Problem
    - Checking profiles table within profiles RLS policy causes infinite recursion
    - Users cannot log in

  2. Solution
    - Revert all policies back to JWT-only checks
    - Remove the is_therapist() function and inline the JWT check
    - This requires users to log out/in after role changes, but prevents recursion

  3. Changes
    - Drop all policies that use is_therapist()
    - Recreate them with direct JWT checks
    - Drop is_therapist() function
*/

-- Drop all policies that use is_therapist()
DROP POLICY IF EXISTS "Therapists can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Therapists can create profiles" ON profiles;
DROP POLICY IF EXISTS "Therapists can view all appointments" ON appointments;
DROP POLICY IF EXISTS "Therapists can create appointments" ON appointments;
DROP POLICY IF EXISTS "Therapists can update appointments" ON appointments;
DROP POLICY IF EXISTS "Therapists can delete appointments" ON appointments;
DROP POLICY IF EXISTS "Therapists can view all exercises" ON exercises;
DROP POLICY IF EXISTS "Therapists can create exercises" ON exercises;
DROP POLICY IF EXISTS "Therapists can update exercises" ON exercises;
DROP POLICY IF EXISTS "Therapists can delete exercises" ON exercises;
DROP POLICY IF EXISTS "Therapists can view all patient records" ON patient_records;
DROP POLICY IF EXISTS "Therapists can create patient records" ON patient_records;
DROP POLICY IF EXISTS "Therapists can update patient records" ON patient_records;
DROP POLICY IF EXISTS "Therapists can delete patient records" ON patient_records;
DROP POLICY IF EXISTS "Therapists can create setup tokens" ON patient_setup_tokens;
DROP POLICY IF EXISTS "Therapists can view setup tokens" ON patient_setup_tokens;

-- Drop the function
DROP FUNCTION IF EXISTS is_therapist();

-- Recreate all policies with JWT-only checks
CREATE POLICY "Therapists can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist');

CREATE POLICY "Therapists can create profiles"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist');

CREATE POLICY "Therapists can view all appointments"
  ON appointments FOR SELECT
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist');

CREATE POLICY "Therapists can create appointments"
  ON appointments FOR INSERT
  TO authenticated
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist');

CREATE POLICY "Therapists can update appointments"
  ON appointments FOR UPDATE
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist');

CREATE POLICY "Therapists can delete appointments"
  ON appointments FOR DELETE
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist');

CREATE POLICY "Therapists can view all exercises"
  ON exercises FOR SELECT
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist');

CREATE POLICY "Therapists can create exercises"
  ON exercises FOR INSERT
  TO authenticated
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist');

CREATE POLICY "Therapists can update exercises"
  ON exercises FOR UPDATE
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist');

CREATE POLICY "Therapists can delete exercises"
  ON exercises FOR DELETE
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist');

CREATE POLICY "Therapists can view all patient records"
  ON patient_records FOR SELECT
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist');

CREATE POLICY "Therapists can create patient records"
  ON patient_records FOR INSERT
  TO authenticated
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist');

CREATE POLICY "Therapists can update patient records"
  ON patient_records FOR UPDATE
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist');

CREATE POLICY "Therapists can delete patient records"
  ON patient_records FOR DELETE
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist');

CREATE POLICY "Therapists can create setup tokens"
  ON patient_setup_tokens FOR INSERT
  TO authenticated
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist');

CREATE POLICY "Therapists can view setup tokens"
  ON patient_setup_tokens FOR SELECT
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist');