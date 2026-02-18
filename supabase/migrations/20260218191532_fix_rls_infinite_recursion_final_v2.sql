/*
  # Fix RLS Infinite Recursion in Profiles Table

  1. Problem
    - The "Therapists can view all profiles" policy causes infinite recursion
    - It queries the profiles table while evaluating a policy on the profiles table
    
  2. Solution
    - Store role in auth.users.raw_app_meta_data
    - Use auth.jwt() to check role without querying profiles table
    - This breaks the recursion cycle
    
  3. Changes
    - Update all existing users to have role in app_meta_data
    - Drop the problematic policy
    - Create new policy using JWT metadata
*/

-- Update existing users to have role in app_meta_data
UPDATE auth.users
SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role', p.role)
FROM profiles p
WHERE auth.users.id = p.id;

-- Drop the problematic policy
DROP POLICY IF EXISTS "Therapists can view all profiles" ON profiles;

-- Create new policy using JWT metadata (no recursion)
CREATE POLICY "Therapists can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    ((auth.jwt()->'app_metadata'->>'role')::text = 'therapist')
  );

-- Create trigger to keep app_meta_data in sync when profile role changes
CREATE OR REPLACE FUNCTION sync_user_role_to_metadata()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE auth.users
  SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role', NEW.role)
  WHERE id = NEW.id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS sync_role_to_metadata ON profiles;
CREATE TRIGGER sync_role_to_metadata
  AFTER INSERT OR UPDATE OF role ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION sync_user_role_to_metadata();
