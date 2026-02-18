/*
  # Patienten-Anmeldedaten aktualisieren

  ## Übersicht
  Aktualisiert alle Patienten-E-Mails auf das Format Vorname@Nachname und setzt einheitliche Passwörter.

  ## Änderungen
  1. Aktualisiert E-Mail-Adressen aller bestehenden Patienten auf Vorname@Nachname
  2. Setzt Passwort für alle Patienten auf "Physiotherapie"
  3. Aktualisiert auch die Identity-Daten

  ## Login-Daten für Patienten
  - Anna Müller: Anna@Müller / Physiotherapie
  - Thomas Weber: Thomas@Weber / Physiotherapie
  - Sarah Schmidt: Sarah@Schmidt / Physiotherapie
  - Michael Bauer: Michael@Bauer / Physiotherapie
  - Lisa Hoffmann: Lisa@Hoffmann / Physiotherapie
  - T. Staub: T@Staub / Physiotherapie
*/

DO $$
DECLARE
  patient_record RECORD;
  first_name text;
  last_name text;
  new_email text;
BEGIN
  -- Durchlaufe alle Patienten
  FOR patient_record IN 
    SELECT id, full_name FROM profiles WHERE role = 'patient'
  LOOP
    -- Extrahiere Vor- und Nachname
    first_name := split_part(patient_record.full_name, ' ', 1);
    last_name := split_part(patient_record.full_name, ' ', 2);
    
    -- Erstelle neue E-Mail im Format Vorname@Nachname
    new_email := first_name || '@' || last_name;
    
    -- Aktualisiere Auth-User
    UPDATE auth.users
    SET 
      email = new_email,
      encrypted_password = crypt('Physiotherapie', gen_salt('bf')),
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
