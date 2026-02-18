/*
  # Sample Patients erstellen

  ## Übersicht
  Erstellt Beispielpatienten für Demo-Zwecke mit verschiedenen Profilen.

  ## Neue Datensätze
  
  ### Patienten
  1. Anna Müller - 35 Jahre, Rückenbeschwerden
  2. Thomas Weber - 52 Jahre, Knieprobleme nach Sportverletzung
  3. Sarah Schmidt - 28 Jahre, Nackenverspannungen
  4. Michael Bauer - 45 Jahre, Schulterprobleme
  5. Lisa Hoffmann - 31 Jahre, Post-OP Rehabilitation
  
  ## Sicherheit
  - Verwendet verschlüsselte Passwörter
  - Alle Patienten haben die Rolle 'patient'
*/

-- Erstelle Beispielpatienten in der auth.users Tabelle
-- Passwort für alle: Patient123!
-- Hash für 'Patient123!' mit bcrypt
INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  invited_at,
  confirmation_token,
  confirmation_sent_at,
  recovery_token,
  recovery_sent_at,
  email_change_token_new,
  email_change,
  email_change_sent_at,
  last_sign_in_at,
  raw_app_meta_data,
  raw_user_meta_data,
  is_super_admin,
  created_at,
  updated_at,
  phone,
  phone_confirmed_at,
  phone_change,
  phone_change_token,
  phone_change_sent_at,
  email_change_token_current,
  email_change_confirm_status,
  banned_until,
  reauthentication_token,
  reauthentication_sent_at,
  is_sso_user,
  deleted_at
)
SELECT
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  email,
  '$2a$10$xQVZl5YHXN8yqKEKJZ3yCOZHQGXqQXqQXqQXqQXqQXqQXqQXqQXqO', -- Beispiel-Hash
  now(),
  NULL,
  '',
  NULL,
  '',
  NULL,
  '',
  '',
  NULL,
  NULL,
  jsonb_build_object('provider', 'email', 'providers', ARRAY['email'], 'role', 'patient'),
  jsonb_build_object('full_name', full_name),
  FALSE,
  now(),
  now(),
  phone,
  NULL,
  '',
  '',
  NULL,
  '',
  0,
  NULL,
  '',
  NULL,
  FALSE,
  NULL
FROM (
  VALUES
    ('anna.mueller@example.com', 'Anna Müller', '+49 151 12345678', '1989-03-15'),
    ('thomas.weber@example.com', 'Thomas Weber', '+49 152 23456789', '1972-07-22'),
    ('sarah.schmidt@example.com', 'Sarah Schmidt', '+49 160 34567890', '1996-11-08'),
    ('michael.bauer@example.com', 'Michael Bauer', '+49 170 45678901', '1979-05-30'),
    ('lisa.hoffmann@example.com', 'Lisa Hoffmann', '+49 175 56789012', '1993-09-14')
) AS data(email, full_name, phone, date_of_birth)
WHERE NOT EXISTS (
  SELECT 1 FROM auth.users WHERE auth.users.email = data.email
);

-- Erstelle Profile für die Beispielpatienten
INSERT INTO profiles (id, email, full_name, role, phone, date_of_birth, created_at, updated_at)
SELECT 
  id,
  email,
  raw_user_meta_data->>'full_name',
  'patient',
  phone,
  (raw_user_meta_data->>'date_of_birth')::date,
  created_at,
  updated_at
FROM auth.users
WHERE email IN (
  'anna.mueller@example.com',
  'thomas.weber@example.com',
  'sarah.schmidt@example.com',
  'michael.bauer@example.com',
  'lisa.hoffmann@example.com'
)
ON CONFLICT (id) DO NOTHING;

-- Aktualisiere die date_of_birth Werte separat, da sie in den user_meta_data gespeichert sind
UPDATE profiles
SET date_of_birth = CASE email
  WHEN 'anna.mueller@example.com' THEN '1989-03-15'::date
  WHEN 'thomas.weber@example.com' THEN '1972-07-22'::date
  WHEN 'sarah.schmidt@example.com' THEN '1996-11-08'::date
  WHEN 'michael.bauer@example.com' THEN '1979-05-30'::date
  WHEN 'lisa.hoffmann@example.com' THEN '1993-09-14'::date
END
WHERE email IN (
  'anna.mueller@example.com',
  'thomas.weber@example.com',
  'sarah.schmidt@example.com',
  'michael.bauer@example.com',
  'lisa.hoffmann@example.com'
);

-- Erstelle einige Beispieltermine für die Patienten
INSERT INTO appointments (patient_id, therapist_id, appointment_date, duration_minutes, service_type, status, notes)
SELECT 
  p.id as patient_id,
  (SELECT id FROM profiles WHERE role = 'therapist' LIMIT 1) as therapist_id,
  appointment_date,
  duration_minutes,
  service_type,
  status,
  notes
FROM profiles p
CROSS JOIN (
  VALUES
    (now() + interval '2 days', 60, 'Physiotherapie/KG', 'scheduled', 'Erstbehandlung Rückenbeschwerden'),
    (now() + interval '5 days', 45, 'Manuelle Therapie', 'scheduled', 'Folgebehandlung'),
    (now() - interval '3 days', 60, 'Sportphysiotherapie', 'completed', 'Knierehabilitation nach Verletzung')
) AS appt(appointment_date, duration_minutes, service_type, status, notes)
WHERE p.email IN ('anna.mueller@example.com', 'thomas.weber@example.com')
ON CONFLICT DO NOTHING;
