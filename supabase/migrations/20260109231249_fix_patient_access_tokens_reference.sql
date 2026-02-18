/*
  # Fix Patient Access Tokens Reference

  1. Changes
    - Ändert `patient_access_tokens.patient_id` um auf `profiles.id` statt `patient_records.id` zu verweisen
    - Entfernt alte Daten aus der Tabelle
    - Aktualisiert RLS Policies

  2. Notes
    - `profiles` ist die Haupttabelle für alle Benutzer (Therapeuten und Patienten)
    - `patient_records` ist nur für medizinische Akten
*/

-- Lösche bestehende Daten (falls vorhanden)
TRUNCATE TABLE patient_access_tokens;

-- Lösche die alte Foreign Key Constraint
ALTER TABLE patient_access_tokens 
DROP CONSTRAINT IF EXISTS patient_access_tokens_patient_id_fkey;

-- Erstelle neue Foreign Key Constraint auf profiles
ALTER TABLE patient_access_tokens
ADD CONSTRAINT patient_access_tokens_patient_id_fkey
FOREIGN KEY (patient_id) REFERENCES profiles(id) ON DELETE CASCADE;

-- Lösche alte RLS Policies
DROP POLICY IF EXISTS "Therapists can create access tokens" ON patient_access_tokens;
DROP POLICY IF EXISTS "Therapists can view access tokens" ON patient_access_tokens;

-- Neue RLS Policy: Jeder authentifizierte Benutzer kann Tokens für Patienten erstellen
CREATE POLICY "Authenticated users can create patient access tokens"
  ON patient_access_tokens FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = patient_id
      AND profiles.role = 'patient'
    )
  );

-- Neue RLS Policy: Jeder authentifizierte Benutzer kann seine eigenen Tokens sehen
CREATE POLICY "Users can view their created tokens"
  ON patient_access_tokens FOR SELECT
  TO authenticated
  USING (created_by = auth.uid());