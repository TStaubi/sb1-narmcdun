/*
  # Allow Service Role to Access Patient Access Tokens

  1. Changes
    - Add RLS policy to allow service role (edge functions) to read patient_access_tokens
    - This is needed for the token-based login flow where edge functions validate tokens
  
  2. Security
    - Only allows SELECT operations
    - Service role is trusted and used only by edge functions
    - Original policies remain in place for authenticated users
*/

-- Drop existing restrictive policies and add service role access
DROP POLICY IF EXISTS "Users can view their created tokens" ON patient_access_tokens;

-- Therapists can view tokens they created
CREATE POLICY "Therapists can view their created tokens"
  ON patient_access_tokens
  FOR SELECT
  TO authenticated
  USING (created_by = auth.uid());

-- Service role (edge functions) can read all tokens for validation
CREATE POLICY "Service role can read tokens for validation"
  ON patient_access_tokens
  FOR SELECT
  TO service_role
  USING (true);
