/*
  # Add recurring appointments support

  1. Changes to appointments table
    - Add `is_recurring` column (boolean) - indicates if appointment repeats
    - Add `recurrence_pattern` column (text) - stores recurrence pattern (weekly, biweekly, etc.)
    - Add `recurrence_end_date` column (timestamptz) - when recurring series ends
    - Add `parent_appointment_id` column (uuid) - links to original appointment if this is a recurring instance
  
  2. Notes
    - Allows therapists to create appointments that repeat weekly
    - Parent appointment tracks the series, child appointments are instances
*/

-- Add columns for recurring appointments
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'appointments' AND column_name = 'is_recurring'
  ) THEN
    ALTER TABLE appointments ADD COLUMN is_recurring boolean DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'appointments' AND column_name = 'recurrence_pattern'
  ) THEN
    ALTER TABLE appointments ADD COLUMN recurrence_pattern text;
    ALTER TABLE appointments ADD CONSTRAINT recurrence_pattern_check 
      CHECK (recurrence_pattern IS NULL OR recurrence_pattern IN ('weekly', 'biweekly', 'monthly'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'appointments' AND column_name = 'recurrence_end_date'
  ) THEN
    ALTER TABLE appointments ADD COLUMN recurrence_end_date timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'appointments' AND column_name = 'parent_appointment_id'
  ) THEN
    ALTER TABLE appointments ADD COLUMN parent_appointment_id uuid REFERENCES appointments(id) ON DELETE CASCADE;
  END IF;
END $$;