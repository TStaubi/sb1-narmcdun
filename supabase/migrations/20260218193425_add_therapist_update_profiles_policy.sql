/*
  # Add Therapist Update Policy for Profiles

  1. Changes
    - Add policy allowing therapists to update patient profiles
    - Therapists can update profiles for users with role 'patient'
    - Therapists cannot update their own or other therapists' profiles through this policy
    
  2. Security
    - Only therapists can update patient profiles
    - Prevents therapists from modifying other therapist accounts
    - Ensures proper separation of concerns
*/

-- Allow therapists to update patient profiles
CREATE POLICY "Therapists can update patient profiles"
  ON profiles FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'therapist'
    )
    AND role = 'patient'
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'therapist'
    )
    AND role = 'patient'
  );
