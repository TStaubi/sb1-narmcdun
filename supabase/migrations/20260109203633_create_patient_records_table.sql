/*
  # Patientenbefunde und Behandlungspläne

  ## Übersicht
  Erstellt Tabellen für Patientenbefunde, Behandlungsziele und Behandlungspläne.

  ## Neue Tabellen
  
  ### `patient_records`
  - `id` (uuid, primary key)
  - `patient_id` (uuid, foreign key -> profiles.id)
  - `therapist_id` (uuid, foreign key -> profiles.id)
  - `diagnosis` (text) - Befund/Diagnose
  - `symptoms` (text[]) - Liste von Symptomen
  - `treatment_goals` (text[]) - Liste von Behandlungszielen
  - `medical_history` (text) - Krankengeschichte
  - `current_medication` (text) - Aktuelle Medikation
  - `notes` (text) - Allgemeine Notizen
  - `status` (text) - Status: active, completed, paused
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ## Sicherheit
  - RLS aktiviert für patient_records
  - Therapeuten können alle Befunde sehen und erstellen
  - Patienten können nur eigene Befunde sehen
*/

-- Erstelle patient_records Tabelle
CREATE TABLE IF NOT EXISTS patient_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  therapist_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  diagnosis text NOT NULL,
  symptoms text[] DEFAULT '{}',
  treatment_goals text[] DEFAULT '{}',
  medical_history text DEFAULT '',
  current_medication text DEFAULT '',
  notes text DEFAULT '',
  status text DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE patient_records ENABLE ROW LEVEL SECURITY;

-- Policies for patient_records
CREATE POLICY "Therapists can view all patient records"
  ON patient_records FOR SELECT
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
  );

CREATE POLICY "Patients can view own records"
  ON patient_records FOR SELECT
  TO authenticated
  USING (patient_id = auth.uid());

CREATE POLICY "Therapists can create patient records"
  ON patient_records FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
  );

CREATE POLICY "Therapists can update patient records"
  ON patient_records FOR UPDATE
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
  )
  WITH CHECK (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
  );

CREATE POLICY "Therapists can delete patient records"
  ON patient_records FOR DELETE
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'therapist'
  );

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_patient_records_patient_id ON patient_records(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_records_therapist_id ON patient_records(therapist_id);
CREATE INDEX IF NOT EXISTS idx_patient_records_status ON patient_records(status);

-- Create trigger to update updated_at
CREATE OR REPLACE FUNCTION update_patient_records_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_patient_records_updated_at_trigger ON patient_records;
CREATE TRIGGER update_patient_records_updated_at_trigger
  BEFORE UPDATE ON patient_records
  FOR EACH ROW
  EXECUTE FUNCTION update_patient_records_updated_at();
