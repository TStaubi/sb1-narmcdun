/*
  # Therapeuten-Account E-Mail und Passwort korrigieren

  ## Übersicht
  Korrigiert die E-Mail-Adresse und das Passwort für den Therapeuten Thomas Staub.

  ## Änderungen
  1. Aktualisiert die E-Mail von anna@müller.de auf inhaber@staub.de
  2. Setzt ein neues Passwort
  3. Aktualisiert auch die Identity-Daten

  ## Login-Daten
  - E-Mail: inhaber@staub.de
  - Passwort: Physio2024!
  - Rolle: therapist
*/

-- Aktualisiere den Auth-User
UPDATE auth.users
SET 
  email = 'inhaber@staub.de',
  encrypted_password = crypt('Physio2024!', gen_salt('bf')),
  raw_user_meta_data = jsonb_build_object('full_name', 'Thomas Staub'),
  updated_at = now()
WHERE id = '8041b7a6-40eb-4b1e-ad15-b992a0b67563';

-- Aktualisiere die Identity
UPDATE auth.identities
SET 
  identity_data = jsonb_build_object(
    'sub', '8041b7a6-40eb-4b1e-ad15-b992a0b67563',
    'email', 'inhaber@staub.de'
  ),
  updated_at = now()
WHERE user_id = '8041b7a6-40eb-4b1e-ad15-b992a0b67563';

-- Stelle sicher, dass das Profil korrekt ist
UPDATE profiles
SET 
  email = 'inhaber@staub.de',
  full_name = 'Thomas Staub',
  role = 'therapist',
  updated_at = now()
WHERE id = '8041b7a6-40eb-4b1e-ad15-b992a0b67563';
