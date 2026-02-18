/*
  # Physiotherapie & Training Staub - Database Schema

  ## Overview
  Complete database schema for physiotherapy practice management system including
  patient management, exercise library, appointment scheduling, and service information.

  ## New Tables

  ### 1. profiles
  Extends auth.users with additional user information and role management
  - `id` (uuid, primary key, references auth.users)
  - `email` (text)
  - `full_name` (text)
  - `role` (text) - 'therapist' or 'patient'
  - `phone` (text, optional)
  - `date_of_birth` (date, optional)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 2. services
  Information about physiotherapy services offered
  - `id` (uuid, primary key)
  - `title` (text) - Service name
  - `slug` (text, unique) - URL-friendly identifier
  - `description` (text) - Detailed service description
  - `category` (text) - 'physiotherapy' or 'personal_training'
  - `order_index` (integer) - Display order
  - `created_at` (timestamptz)

  ### 3. exercises
  Video exercise library
  - `id` (uuid, primary key)
  - `title` (text) - Exercise name
  - `description` (text) - Exercise instructions
  - `video_url` (text) - URL to video file
  - `thumbnail_url` (text, optional) - Preview image
  - `duration_minutes` (integer, optional)
  - `difficulty` (text) - 'beginner', 'intermediate', 'advanced'
  - `created_by` (uuid, references profiles)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 4. patient_exercises
  Exercises assigned to specific patients
  - `id` (uuid, primary key)
  - `patient_id` (uuid, references profiles)
  - `exercise_id` (uuid, references exercises)
  - `assigned_by` (uuid, references profiles) - Therapist who assigned
  - `notes` (text, optional) - Special instructions
  - `sets` (integer, optional)
  - `repetitions` (integer, optional)
  - `assigned_at` (timestamptz)

  ### 5. appointments
  Appointment scheduling system
  - `id` (uuid, primary key)
  - `patient_id` (uuid, references profiles)
  - `therapist_id` (uuid, references profiles)
  - `appointment_date` (timestamptz)
  - `duration_minutes` (integer) - Default 30
  - `service_type` (text) - Type of treatment
  - `status` (text) - 'scheduled', 'completed', 'cancelled'
  - `notes` (text, optional)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ## Security (Row Level Security)

  All tables have RLS enabled with the following policies:

  ### profiles
  - Therapists can view and manage all profiles
  - Patients can only view and update their own profile

  ### services
  - Public read access (anyone can view services)
  - Only therapists can create/update services

  ### exercises
  - Therapists can create and manage all exercises
  - Patients can only view exercises assigned to them

  ### patient_exercises
  - Therapists can assign and manage all patient exercises
  - Patients can only view exercises assigned to them

  ### appointments
  - Therapists can view and manage all appointments
  - Patients can only view their own appointments
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text NOT NULL,
  role text NOT NULL CHECK (role IN ('therapist', 'patient')),
  phone text,
  date_of_birth date,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create services table
CREATE TABLE IF NOT EXISTS services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text NOT NULL,
  category text NOT NULL CHECK (category IN ('physiotherapy', 'personal_training')),
  order_index integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create exercises table
CREATE TABLE IF NOT EXISTS exercises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  video_url text NOT NULL,
  thumbnail_url text,
  duration_minutes integer,
  difficulty text NOT NULL CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create patient_exercises table
CREATE TABLE IF NOT EXISTS patient_exercises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  exercise_id uuid NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
  assigned_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  notes text,
  sets integer,
  repetitions integer,
  assigned_at timestamptz DEFAULT now(),
  UNIQUE(patient_id, exercise_id)
);

-- Create appointments table
CREATE TABLE IF NOT EXISTS appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  therapist_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  appointment_date timestamptz NOT NULL,
  duration_minutes integer DEFAULT 30,
  service_type text,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_services_category ON services(category);
CREATE INDEX IF NOT EXISTS idx_patient_exercises_patient ON patient_exercises(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_patient ON appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_therapist ON appointments(therapist_id);
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(appointment_date);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE patient_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

-- Policies for profiles table
CREATE POLICY "Therapists can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
    )
  );

CREATE POLICY "Patients can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Therapists can create profiles"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
    )
  );

-- Policies for services table
CREATE POLICY "Anyone can view services"
  ON services FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Therapists can manage services"
  ON services FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
    )
  );

-- Policies for exercises table
CREATE POLICY "Therapists can view all exercises"
  ON exercises FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
    )
  );

CREATE POLICY "Patients can view assigned exercises"
  ON exercises FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM patient_exercises
      WHERE patient_exercises.exercise_id = exercises.id
      AND patient_exercises.patient_id = auth.uid()
    )
  );

CREATE POLICY "Therapists can create exercises"
  ON exercises FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
    )
  );

CREATE POLICY "Therapists can update exercises"
  ON exercises FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
    )
  );

CREATE POLICY "Therapists can delete exercises"
  ON exercises FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
    )
  );

-- Policies for patient_exercises table
CREATE POLICY "Therapists can view all patient exercises"
  ON patient_exercises FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
    )
  );

CREATE POLICY "Patients can view own exercises"
  ON patient_exercises FOR SELECT
  TO authenticated
  USING (patient_id = auth.uid());

CREATE POLICY "Therapists can assign exercises"
  ON patient_exercises FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
    )
  );

CREATE POLICY "Therapists can update patient exercises"
  ON patient_exercises FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
    )
  );

CREATE POLICY "Therapists can delete patient exercises"
  ON patient_exercises FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
    )
  );

-- Policies for appointments table
CREATE POLICY "Therapists can view all appointments"
  ON appointments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
    )
  );

CREATE POLICY "Patients can view own appointments"
  ON appointments FOR SELECT
  TO authenticated
  USING (patient_id = auth.uid());

CREATE POLICY "Therapists can create appointments"
  ON appointments FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
    )
  );

CREATE POLICY "Therapists can update appointments"
  ON appointments FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
    )
  );

CREATE POLICY "Therapists can delete appointments"
  ON appointments FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'therapist'
    )
  );

-- Insert default services
INSERT INTO services (title, slug, description, category, order_index) VALUES
  ('Physiotherapie/KG', 'physiotherapie-kg', 'Krankengymnastik ist eine Behandlungsform, mit der Krankheiten aus fast allen medizinischen Fachbereichen behandelt werden können.', 'physiotherapy', 1),
  ('Manuelle Therapie', 'manuelle-therapie', 'Die Manuelle Therapie befasst sich mit speziellen diagnostischen und therapeutischen Verfahren, die der Auffindung und Behandlung von reversiblen Funktionsstörungen am Bewegungsapparat dienen.', 'physiotherapy', 2),
  ('KG-Gerät/Sensomotorik', 'kg-geraet-sensomotorik', 'Gerätegestützte Krankengymnastik zur Verbesserung von Kraft, Koordination und Körperwahrnehmung.', 'physiotherapy', 3),
  ('Bobath/KG-Neuro', 'bobath-kg-neuro', 'Spezialisierte Behandlung für neurologische Erkrankungen nach dem Bobath-Konzept.', 'physiotherapy', 4),
  ('Manuelle Lymphdrainage & Kompression', 'lymphdrainage-kompression', 'Entstauungstherapie zur Behandlung von Lymphödemen und Schwellungen.', 'physiotherapy', 5),
  ('Sportphysiotherapie', 'sportphysiotherapie', 'Spezialisierte Behandlung für Sportverletzungen und Leistungsoptimierung.', 'physiotherapy', 6),
  ('Kinesio Taping', 'kinesio-taping', 'Elastische Tape-Technik zur Unterstützung der Muskulatur und Verbesserung der Heilung.', 'physiotherapy', 7),
  ('Klassisches Tape', 'klassisches-tape', 'Stabilisierendes Tape zur Unterstützung von Gelenken und Muskeln.', 'physiotherapy', 8),
  ('LNB-Schmerztherapie', 'lnb-schmerztherapie', 'Liebscher & Bracht Schmerztherapie zur nachhaltigen Schmerzbehandlung.', 'physiotherapy', 9),
  ('Osteopathische Techniken', 'osteopathische-techniken', 'Ganzheitliche manuelle Behandlungsmethoden zur Förderung der Selbstheilung.', 'physiotherapy', 10),
  ('TRX-Training', 'trx-training', 'Schlingentraining für funktionelles Ganzkörpertraining.', 'personal_training', 11),
  ('Funktional Training', 'funktional-training', 'Alltagsorientiertes Training zur Verbesserung von Kraft, Beweglichkeit und Koordination.', 'personal_training', 12),
  ('Rip Trainer', 'rip-trainer', 'Rotationstraining für Core-Stabilität und funktionelle Kraft.', 'personal_training', 13),
  ('Lang- & Kurzhantel', 'lang-kurzhantel', 'Klassisches Krafttraining mit freien Gewichten.', 'personal_training', 14),
  ('Galileo Training', 'galileo-training', 'Vibrationstraining zur Verbesserung von Kraft, Balance und Koordination.', 'personal_training', 15),
  ('Faszien & Flossing', 'faszien-flossing', 'Faszientraining und Flossing-Techniken zur Verbesserung der Beweglichkeit.', 'personal_training', 16)
ON CONFLICT (slug) DO NOTHING;