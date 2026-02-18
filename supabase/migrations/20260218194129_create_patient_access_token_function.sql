/*
  # Create Function to Generate Patient Access Tokens

  1. New Functions
    - `create_patient_access_token` - Generates a new access token for a patient
      - Parameters: p_patient_id (uuid)
      - Returns: JSON with token and expiry information
      
  2. Security
    - Function is SECURITY DEFINER to allow therapists to create tokens
    - Validates that the calling user is the therapist for the patient
    
  3. Notes
    - Tokens expire after 24 hours by default
    - Returns the generated token for immediate use
*/

CREATE OR REPLACE FUNCTION create_patient_access_token(p_patient_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_token text;
  v_expires_at timestamptz;
  v_therapist_id uuid;
BEGIN
  -- Get the therapist ID for this patient
  SELECT therapist_id INTO v_therapist_id
  FROM patient_records
  WHERE id = p_patient_id;

  -- Check if the calling user is the therapist
  IF v_therapist_id != auth.uid() THEN
    RAISE EXCEPTION 'Not authorized to create token for this patient';
  END IF;

  -- Set expiration to 24 hours from now
  v_expires_at := now() + interval '24 hours';

  -- Insert a new token and get it
  INSERT INTO patient_access_tokens (patient_id, expires_at, created_by)
  VALUES (p_patient_id, v_expires_at, auth.uid())
  RETURNING token INTO v_token;

  -- Return the token and expiry info
  RETURN json_build_object(
    'token', v_token,
    'expires_at', v_expires_at,
    'patient_id', p_patient_id
  );
END;
$$;