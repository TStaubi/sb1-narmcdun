/*
  # Update Exercises Structure for Patient-Specific Videos

  1. Database Changes
    - Modify exercises table to link directly to patient_records
    - Add patient_record_id foreign key
    - Add fields for video metadata (sets, repetitions, notes)
    - Remove patient_exercises table (no longer needed)

  2. New Structure
    - Each exercise is now directly linked to a specific patient record
    - Videos are uploaded per patient
    - Exercise metadata (sets, reps, notes) stored directly in exercises table

  3. Security (RLS Policies)
    - Therapists can manage all exercises
    - Patients can only view exercises linked to their patient records
*/

-- Drop patient_exercises table first (if exists)
DROP TABLE IF EXISTS patient_exercises CASCADE;

-- Add new columns to exercises table for patient-specific data
DO $$
BEGIN
  -- Add patient_record_id to link exercises directly to patient records
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'exercises' AND column_name = 'patient_record_id'
  ) THEN
    ALTER TABLE exercises ADD COLUMN patient_record_id uuid REFERENCES patient_records(id) ON DELETE CASCADE;
  END IF;

  -- Add sets field
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'exercises' AND column_name = 'sets'
  ) THEN
    ALTER TABLE exercises ADD COLUMN sets integer;
  END IF;

  -- Add repetitions field
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'exercises' AND column_name = 'repetitions'
  ) THEN
    ALTER TABLE exercises ADD COLUMN repetitions integer;
  END IF;

  -- Add notes field for special instructions
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'exercises' AND column_name = 'notes'
  ) THEN
    ALTER TABLE exercises ADD COLUMN notes text;
  END IF;
END $$;

-- Update exercises table indexes
DROP INDEX IF EXISTS idx_patient_exercises_patient;
CREATE INDEX IF NOT EXISTS idx_exercises_patient_record ON exercises(patient_record_id);

-- Update RLS policies for exercises table

-- Drop old policies
DROP POLICY IF EXISTS "Therapists can view all exercises" ON exercises;
DROP POLICY IF EXISTS "Patients can view assigned exercises" ON exercises;
DROP POLICY IF EXISTS "Therapists can create exercises" ON exercises;
DROP POLICY IF EXISTS "Therapists can update exercises" ON exercises;
DROP POLICY IF EXISTS "Therapists can delete exercises" ON exercises;

-- Create new policies for patient-record-specific exercises

CREATE POLICY "Therapists can view all exercises"
  ON exercises FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
    )
  );

CREATE POLICY "Patients can view their own exercises"
  ON exercises FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM patient_records pr
      WHERE pr.id = exercises.patient_record_id
      AND pr.patient_id = auth.uid()
    )
  );

CREATE POLICY "Therapists can create exercises"
  ON exercises FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
    )
  );

CREATE POLICY "Therapists can update exercises"
  ON exercises FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
    )
  );

CREATE POLICY "Therapists can delete exercises"
  ON exercises FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
    )
  );
