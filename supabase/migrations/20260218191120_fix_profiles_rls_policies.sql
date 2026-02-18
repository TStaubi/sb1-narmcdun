/*
  # Fix Profiles RLS Policies

  1. Changes
    - Drop old policies that relied on app_metadata
    - Create new policies that use the profiles table role column
    - Allow users to view their own profile
    - Allow therapists to view all profiles
    
  2. Security
    - Users can only see their own profile
    - Therapists can see all profiles
    - Only system can insert profiles (during signup)
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Therapists can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Therapists can create profiles" ON profiles;

-- Users can view their own profile
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Therapists can view all profiles
CREATE POLICY "Therapists can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'therapist'
    )
  );

-- Allow signup to create profiles
CREATE POLICY "Enable insert for authentication"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);
