/*
  # Update appointments table to support time slots

  1. Changes
    - Add `start_time` column (time) - Start time of the appointment
    - Add `end_time` column (time) - End time of the appointment
    - Keep existing `appointment_date` as timestamptz for backwards compatibility
    
  2. Notes
    - We're adding new columns alongside the existing structure
    - The system can use start_time/end_time for the new scheduler
    - Existing appointments will have NULL for these fields initially
*/

-- Add start_time and end_time columns if they don't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'appointments' AND column_name = 'start_time'
  ) THEN
    ALTER TABLE appointments ADD COLUMN start_time time;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'appointments' AND column_name = 'end_time'
  ) THEN
    ALTER TABLE appointments ADD COLUMN end_time time;
  END IF;
END $$;