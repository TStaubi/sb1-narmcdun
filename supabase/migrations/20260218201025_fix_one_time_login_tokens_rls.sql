/*
  # Fix RLS policies for one_time_login_tokens

  1. Changes
    - Add service_role policy to allow Edge Functions to access one_time_login_tokens
    
  2. Security
    - Service role can perform all operations (needed for Edge Functions)
    - No user-facing policies needed (tokens are internal only)
*/

-- Add service role policy for one_time_login_tokens
CREATE POLICY "Service role can access all one-time tokens"
  ON one_time_login_tokens
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
