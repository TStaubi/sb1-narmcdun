/*
  # Remove Duplicate Appointments and Add Unique Constraint

  1. Changes
    - Remove duplicate appointments (keep only the most recent one for each time slot)
    - Add unique constraint on (appointment_date, start_time) to prevent future double booking

  2. Security
    - This constraint works at the database level and prevents race conditions
    - Even if multiple users try to book the same slot simultaneously, only one will succeed
*/

-- Remove duplicate appointments, keeping only the one with the highest ID (most recent)
DELETE FROM appointments a
USING appointments b
WHERE a.id < b.id 
  AND a.appointment_date = b.appointment_date 
  AND a.start_time = b.start_time;

-- Add unique constraint to prevent double booking of time slots
CREATE UNIQUE INDEX IF NOT EXISTS unique_appointment_time_slot 
ON appointments(appointment_date, start_time);
