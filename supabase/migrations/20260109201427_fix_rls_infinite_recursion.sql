/*
  # Fix RLS Infinite Recursion

  ## Problem
  The existing policies cause infinite recursion because they query the profiles table 
  within policies that protect the profiles table itself.

  ## Solution
  1. Store user role in auth.users raw_app_meta_data for direct access via auth.jwt()
  2. Drop all existing policies that cause recursion
  3. Recreate policies using auth.jwt() instead of querying profiles table
  4. Update existing user's metadata with their role

  ## Changes
  - Drop and recreate all policies for profiles, services, exercises, patient_exercises, appointments
  - Use auth.jwt() to check roles instead of querying profiles table
  - Update existing users' metadata with their role
*/

-- First, update existing users' metadata with their role
UPDATE auth.users
SET raw_app_meta_data = 
  COALESCE(raw_app_meta_data, '{}'::jsonb) || 
  jsonb_build_object('role', (SELECT role FROM profiles WHERE profiles.id = auth.users.id))
WHERE id IN (SELECT id FROM profiles);

-- Drop all existing policies
DROP POLICY IF EXISTS "Therapists can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Patients can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Therapists can create profiles" ON profiles;

DROP POLICY IF EXISTS "Anyone can view services" ON services;
DROP POLICY IF EXISTS "Therapists can manage services" ON services;

DROP POLICY IF EXISTS "Therapists can view all exercises" ON exercises;
DROP POLICY IF EXISTS "Patients can view assigned exercises" ON exercises;
DROP POLICY IF EXISTS "Therapists can create exercises" ON exercises;
DROP POLICY IF EXISTS "Therapists can update exercises" ON exercises;
DROP POLICY IF EXISTS "Therapists can delete exercises" ON exercises;

DROP POLICY IF EXISTS "Therapists can view all patient exercises" ON patient_exercises;
DROP POLICY IF EXISTS "Patients can view own exercises" ON patient_exercises;
DROP POLICY IF EXISTS "Therapists can assign exercises" ON patient_exercises;
DROP POLICY IF EXISTS "Therapists can update patient exercises" ON patient_exercises;
DROP POLICY IF EXISTS "Therapists can delete patient exercises" ON patient_exercises;

DROP POLICY IF EXISTS "Therapists can view all appointments" ON appointments;
DROP POLICY IF EXISTS "Patients can view own appointments" ON appointments;
DROP POLICY IF EXISTS "Therapists can create appointments" ON appointments;
DROP POLICY IF EXISTS "Therapists can update appointments" ON appointments;
DROP POLICY IF EXISTS "Therapists can delete appointments" ON appointments;

-- Create new policies for profiles table using auth.jwt()
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Therapists can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
  );

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Therapists can create profiles"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
  );

-- Policies for services table
CREATE POLICY "Anyone can view services"
  ON services FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Therapists can insert services"
  ON services FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
  );

CREATE POLICY "Therapists can update services"
  ON services FOR UPDATE
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
  )
  WITH CHECK (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
  );

CREATE POLICY "Therapists can delete services"
  ON services FOR DELETE
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
  );

-- Policies for exercises table
CREATE POLICY "Therapists can view all exercises"
  ON exercises FOR SELECT
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
  );

CREATE POLICY "Patients can view assigned exercises"
  ON exercises FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM patient_exercises
      WHERE patient_exercises.exercise_id = exercises.id
      AND patient_exercises.patient_id = auth.uid()
    )
  );

CREATE POLICY "Therapists can create exercises"
  ON exercises FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
  );

CREATE POLICY "Therapists can update exercises"
  ON exercises FOR UPDATE
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
  )
  WITH CHECK (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
  );

CREATE POLICY "Therapists can delete exercises"
  ON exercises FOR DELETE
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
  );

-- Policies for patient_exercises table
CREATE POLICY "Therapists can view all patient exercises"
  ON patient_exercises FOR SELECT
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
  );

CREATE POLICY "Patients can view own exercises"
  ON patient_exercises FOR SELECT
  TO authenticated
  USING (patient_id = auth.uid());

CREATE POLICY "Therapists can assign exercises"
  ON patient_exercises FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
  );

CREATE POLICY "Therapists can update patient exercises"
  ON patient_exercises FOR UPDATE
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
  )
  WITH CHECK (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
  );

CREATE POLICY "Therapists can delete patient exercises"
  ON patient_exercises FOR DELETE
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
  );

-- Policies for appointments table
CREATE POLICY "Therapists can view all appointments"
  ON appointments FOR SELECT
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
  );

CREATE POLICY "Patients can view own appointments"
  ON appointments FOR SELECT
  TO authenticated
  USING (patient_id = auth.uid());

CREATE POLICY "Therapists can create appointments"
  ON appointments FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
  );

CREATE POLICY "Therapists can update appointments"
  ON appointments FOR UPDATE
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
  )
  WITH CHECK (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
  );

CREATE POLICY "Therapists can delete appointments"
  ON appointments FOR DELETE
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
  );

-- Create a function to automatically update user metadata when profile is created/updated
CREATE OR REPLACE FUNCTION sync_user_role_to_metadata()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE auth.users
  SET raw_app_meta_data = 
    COALESCE(raw_app_meta_data, '{}'::jsonb) || 
    jsonb_build_object('role', NEW.role)
  WHERE id = NEW.id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to keep role in sync
DROP TRIGGER IF EXISTS sync_user_role_trigger ON profiles;
CREATE TRIGGER sync_user_role_trigger
  AFTER INSERT OR UPDATE OF role ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION sync_user_role_to_metadata();
