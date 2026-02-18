/*
  # Fix: Patienten-E-Mail Format ohne Umlaute

  ## Problem
  E-Mail-Adressen mit Umlauten können Authentifizierungsprobleme verursachen.

  ## Lösung
  1. Konvertiert Umlaute in der E-Mail-Adresse zu ASCII-Äquivalenten
     - ä → ae, ö → oe, ü → ue, ß → ss
  2. Verwendet Kleinbuchstaben für E-Mails
  3. Aktualisiert bestehende Patienten
  4. Aktualisiert Trigger-Funktion für neue Patienten

  ## Neue Login-Daten
  - Anna Müller: anna@mueller / Physiotherapie
  - Thomas Weber: thomas@weber / Physiotherapie
  - Sarah Schmidt: sarah@schmidt / Physiotherapie
  - Michael Bauer: michael@bauer / Physiotherapie
  - Lisa Hoffmann: lisa@hoffmann / Physiotherapie
  - T. Staub: t@staub / Physiotherapie
*/

-- Funktion zum Umwandeln von Umlauten
CREATE OR REPLACE FUNCTION normalize_german_name(input_text text)
RETURNS text AS $$
BEGIN
  RETURN lower(
    replace(
      replace(
        replace(
          replace(
            replace(input_text, 'ä', 'ae'),
          'ö', 'oe'),
        'ü', 'ue'),
      'ß', 'ss'),
    'Ä', 'ae')
  );
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Aktualisiere bestehende Patienten-E-Mails
DO $$
DECLARE
  patient_record RECORD;
  first_name text;
  last_name text;
  new_email text;
BEGIN
  FOR patient_record IN 
    SELECT id, full_name FROM profiles WHERE role = 'patient'
  LOOP
    first_name := split_part(patient_record.full_name, ' ', 1);
    last_name := split_part(patient_record.full_name, ' ', 2);
    
    -- Normalisiere Namen und erstelle E-Mail
    new_email := normalize_german_name(first_name) || '@' || normalize_german_name(last_name);
    
    -- Aktualisiere Auth-User
    UPDATE auth.users
    SET 
      email = new_email,
      encrypted_password = crypt('Physiotherapie', gen_salt('bf')),
      email_confirmed_at = now(),
      updated_at = now()
    WHERE id = patient_record.id;
    
    -- Aktualisiere Identity
    UPDATE auth.identities
    SET 
      identity_data = jsonb_build_object(
        'sub', patient_record.id::text,
        'email', new_email
      ),
      updated_at = now()
    WHERE user_id = patient_record.id;
    
    -- Aktualisiere Profil
    UPDATE profiles
    SET 
      email = new_email,
      updated_at = now()
    WHERE id = patient_record.id;
  END LOOP;
END $$;

-- Aktualisiere Trigger-Funktion
CREATE OR REPLACE FUNCTION auto_set_patient_credentials()
RETURNS TRIGGER AS $$
DECLARE
  first_name text;
  last_name text;
  new_email text;
BEGIN
  IF NEW.role = 'patient' THEN
    first_name := split_part(NEW.full_name, ' ', 1);
    last_name := split_part(NEW.full_name, ' ', 2);
    
    -- Normalisiere Namen und erstelle E-Mail
    new_email := normalize_german_name(first_name) || '@' || normalize_german_name(last_name);
    
    NEW.email := new_email;
    
    UPDATE auth.users
    SET 
      email = new_email,
      encrypted_password = crypt('Physiotherapie', gen_salt('bf')),
      email_confirmed_at = now(),
      raw_user_meta_data = jsonb_build_object('full_name', NEW.full_name),
      updated_at = now()
    WHERE id = NEW.id;
    
    INSERT INTO auth.identities (
      id,
      user_id,
      identity_data,
      provider,
      last_sign_in_at,
      created_at,
      updated_at
    )
    VALUES (
      gen_random_uuid(),
      NEW.id,
      jsonb_build_object(
        'sub', NEW.id::text,
        'email', new_email
      ),
      'email',
      now(),
      now(),
      now()
    )
    ON CONFLICT (provider, user_id) DO UPDATE
    SET 
      identity_data = jsonb_build_object(
        'sub', NEW.id::text,
        'email', new_email
      ),
      updated_at = now();
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
