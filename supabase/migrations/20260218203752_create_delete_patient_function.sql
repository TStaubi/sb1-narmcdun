/*
  # Funktion zum Löschen von Patienten

  ## Zweck
  Erstellt eine Funktion zum sicheren Löschen von Patienten und aller zugehörigen Daten.

  ## Gelöschte Daten
  1. Alle Übungen des Patienten (exercises)
  2. Alle Termine des Patienten (appointments)
  3. Alle Patientenakten (patient_records)
  4. Patientenprofil (profiles)
  5. Auth-User (auth.users)
  6. Alle One-Time-Login-Tokens
  7. Alle Patient-Access-Tokens
  8. Short-Links

  ## Sicherheit
  - Nur Therapeuten können Patienten löschen
  - Löscht alle abhängigen Daten in korrekter Reihenfolge
  - Verwendet CASCADE wo möglich, prüft aber explizit
*/

CREATE OR REPLACE FUNCTION delete_patient(patient_id uuid)
RETURNS void AS $$
DECLARE
  record_ids uuid[];
BEGIN
  -- Prüfe ob der aufrufende User ein Therapeut ist
  IF NOT EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() AND role = 'therapist'
  ) THEN
    RAISE EXCEPTION 'Nur Therapeuten können Patienten löschen';
  END IF;

  -- Prüfe ob der zu löschende User ein Patient ist
  IF NOT EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = patient_id AND role = 'patient'
  ) THEN
    RAISE EXCEPTION 'Der angegebene User ist kein Patient';
  END IF;

  -- Sammle alle Patient Record IDs
  SELECT array_agg(id) INTO record_ids
  FROM patient_records
  WHERE patient_records.patient_id = delete_patient.patient_id;

  -- Lösche Übungen (referenzieren patient_records)
  IF record_ids IS NOT NULL THEN
    DELETE FROM exercises WHERE patient_record_id = ANY(record_ids);
  END IF;

  -- Lösche Termine
  DELETE FROM appointments WHERE appointments.patient_id = delete_patient.patient_id;

  -- Lösche Patientenakten
  DELETE FROM patient_records WHERE patient_records.patient_id = delete_patient.patient_id;

  -- Lösche One-Time-Login-Tokens
  DELETE FROM one_time_login_tokens WHERE one_time_login_tokens.patient_id = delete_patient.patient_id;

  -- Lösche Patient-Access-Tokens
  DELETE FROM patient_access_tokens WHERE patient_access_tokens.patient_id = delete_patient.patient_id;

  -- Lösche Short-Links
  DELETE FROM short_links WHERE short_links.patient_id = delete_patient.patient_id;

  -- Lösche Profil
  DELETE FROM profiles WHERE id = delete_patient.patient_id;

  -- Lösche Auth-User (CASCADE löscht auch auth.identities)
  DELETE FROM auth.users WHERE id = delete_patient.patient_id;

END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
