/*
  # Automatische Generierung von Patienten-Anmeldedaten

  ## Übersicht
  Erstellt eine Trigger-Funktion, die automatisch für neue Patienten die E-Mail-Adresse 
  im Format Vorname@Nachname generiert und das Passwort auf "Physiotherapie" setzt.

  ## Änderungen
  1. Erstellt eine Trigger-Funktion für neue Patienten
  2. Registriert den Trigger auf der profiles Tabelle
  3. Aktualisiert Auth-User und Identity automatisch

  ## Funktionsweise
  Wenn ein neuer Patient erstellt wird:
  - E-Mail wird automatisch zu Vorname@Nachname
  - Passwort wird auf "Physiotherapie" gesetzt
*/

-- Funktion zum automatischen Setzen von Patienten-Anmeldedaten
CREATE OR REPLACE FUNCTION auto_set_patient_credentials()
RETURNS TRIGGER AS $$
DECLARE
  first_name text;
  last_name text;
  new_email text;
BEGIN
  -- Nur für neue Patienten
  IF NEW.role = 'patient' THEN
    -- Extrahiere Vor- und Nachname
    first_name := split_part(NEW.full_name, ' ', 1);
    last_name := split_part(NEW.full_name, ' ', 2);
    
    -- Erstelle E-Mail im Format Vorname@Nachname
    new_email := first_name || '@' || last_name;
    
    -- Setze die E-Mail im neuen Profil
    NEW.email := new_email;
    
    -- Aktualisiere Auth-User (falls bereits vorhanden)
    UPDATE auth.users
    SET 
      email = new_email,
      encrypted_password = crypt('Physiotherapie', gen_salt('bf')),
      raw_user_meta_data = jsonb_build_object('full_name', NEW.full_name),
      updated_at = now()
    WHERE id = NEW.id;
    
    -- Aktualisiere oder erstelle Identity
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

-- Lösche den Trigger falls er bereits existiert
DROP TRIGGER IF EXISTS on_patient_created ON profiles;

-- Erstelle den Trigger
CREATE TRIGGER on_patient_created
  BEFORE INSERT ON profiles
  FOR EACH ROW
  WHEN (NEW.role = 'patient')
  EXECUTE FUNCTION auto_set_patient_credentials();

-- Erstelle auch einen Trigger für Updates (falls der Name geändert wird)
DROP TRIGGER IF EXISTS on_patient_updated ON profiles;

CREATE TRIGGER on_patient_updated
  BEFORE UPDATE OF full_name ON profiles
  FOR EACH ROW
  WHEN (NEW.role = 'patient' AND OLD.full_name IS DISTINCT FROM NEW.full_name)
  EXECUTE FUNCTION auto_set_patient_credentials();
