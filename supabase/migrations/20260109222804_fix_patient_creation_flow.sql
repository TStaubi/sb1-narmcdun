/*
  # Fix Patient Creation Flow

  1. Changes
    - Create a database function for therapists to create new patients
    - This function runs with elevated privileges to bypass RLS during patient creation
    - The function creates both the auth user and the profile in one transaction

  2. Security
    - Function can only be called by authenticated therapists
    - Uses SECURITY DEFINER to bypass RLS temporarily
    - Validates therapist role before allowing patient creation
*/

-- Create a function to create patients (called by therapists)
CREATE OR REPLACE FUNCTION create_patient(
  patient_email text,
  patient_name text,
  patient_phone text DEFAULT NULL,
  patient_dob date DEFAULT NULL
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_user_id uuid;
  temp_password text;
  setup_token text;
  token_expires timestamptz;
  result json;
BEGIN
  -- Check if caller is a therapist
  IF NOT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
    AND role = 'therapist'
  ) THEN
    RAISE EXCEPTION 'Only therapists can create patients';
  END IF;

  -- Generate a random temporary password
  temp_password := encode(gen_random_bytes(32), 'base64');

  -- Create the auth user (this bypasses RLS due to SECURITY DEFINER)
  INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    confirmation_token,
    recovery_token,
    email_change_token_new,
    email_change,
    created_at,
    updated_at,
    confirmation_sent_at,
    raw_app_meta_data,
    raw_user_meta_data,
    is_super_admin
  )
  VALUES (
    '00000000-0000-0000-0000-000000000000',
    gen_random_uuid(),
    'authenticated',
    'authenticated',
    patient_email,
    crypt(temp_password, gen_salt('bf')),
    now(),
    '',
    '',
    '',
    '',
    now(),
    now(),
    now(),
    '{"provider":"email","providers":["email"],"role":"patient"}'::jsonb,
    '{}'::jsonb,
    false
  )
  RETURNING id INTO new_user_id;

  -- Create the profile
  INSERT INTO profiles (id, email, full_name, role, phone, date_of_birth)
  VALUES (new_user_id, patient_email, patient_name, 'patient', patient_phone, patient_dob);

  -- Generate setup token
  setup_token := encode(gen_random_bytes(32), 'hex') || floor(extract(epoch from now()))::text;
  token_expires := now() + interval '7 days';

  -- Create setup token
  INSERT INTO patient_setup_tokens (patient_id, token, expires_at)
  VALUES (new_user_id, setup_token, token_expires);

  -- Return result
  result := json_build_object(
    'user_id', new_user_id,
    'setup_token', setup_token,
    'expires_at', token_expires
  );

  RETURN result;
END;
$$;

-- Grant execute permission to authenticated users (function itself checks for therapist role)
GRANT EXECUTE ON FUNCTION create_patient TO authenticated;
