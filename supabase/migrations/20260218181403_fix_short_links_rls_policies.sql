/*
  # Fix Short Links RLS Policies

  1. Changes
    - Drop existing policies that cause infinite recursion
    - Create simpler policies using profiles table instead of auth.users
    - Allow therapists to create and view their short links based on profiles table

  2. Security
    - Therapists can only create links for themselves
    - Therapists can only view their own links
    - Service role has full access for edge functions
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Therapists can create short links" ON short_links;
DROP POLICY IF EXISTS "Therapists can view their short links" ON short_links;

-- Create new policies using profiles table
CREATE POLICY "Therapists can create short links"
  ON short_links FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'therapist'
    )
    AND therapist_id = auth.uid()
  );

CREATE POLICY "Therapists can view their short links"
  ON short_links FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'therapist'
    )
    AND therapist_id = auth.uid()
  );