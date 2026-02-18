/*
  # Fix Therapist View Patients Issue

  1. Problem
    - Therapists cannot see patients they create because the JWT token needs to be refreshed after role assignment
    - Current RLS policy only checks JWT app_metadata which doesn't update until user logs out and back in

  2. Solution
    - Update RLS policy to check BOTH JWT app_metadata AND the profiles table directly
    - This allows therapists to see patients immediately without requiring re-authentication

  3. Changes
    - Drop existing "Therapists can view all profiles" policy
    - Create new policy that checks profiles.role in addition to JWT
*/

-- Drop the existing policy
DROP POLICY IF EXISTS "Therapists can view all profiles" ON profiles;

-- Create new policy that checks both JWT and profiles table
CREATE POLICY "Therapists can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    -- Check if user is therapist via JWT OR via profiles table
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
    OR
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'therapist'
    )
  );