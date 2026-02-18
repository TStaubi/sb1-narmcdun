/*
  # Reauthentifizierung für Rollenaktualisierung erzwingen

  ## Problem
  Bestehende Benutzersitzungen haben möglicherweise nicht die aktualisierte Rolle im JWT.
  Patienten werden nicht angezeigt, weil das JWT des Therapeuten die Rolle nicht enthält.

  ## Lösung
  1. Stelle sicher, dass alle Benutzer die Rolle in raw_app_meta_data haben
  2. Invalide bestehende Sitzungen, sodass sich Benutzer neu anmelden müssen
  3. Beim nächsten Login wird das JWT die korrekte Rolle enthalten

  ## Änderungen
  - Aktualisiert updated_at für alle Benutzer, um Sitzungen zu invalidieren
  - Stellt sicher, dass raw_app_meta_data die Rolle enthält
*/

-- Stelle sicher, dass alle Benutzer die Rolle in raw_app_meta_data haben
UPDATE auth.users
SET raw_app_meta_data = 
  COALESCE(raw_app_meta_data, '{}'::jsonb) || 
  jsonb_build_object('role', (SELECT role FROM profiles WHERE profiles.id = auth.users.id))
WHERE id IN (SELECT id FROM profiles)
AND (raw_app_meta_data->>'role' IS NULL OR raw_app_meta_data->>'role' = '');

-- Invalidiere alle bestehenden Sitzungen durch Aktualisierung von updated_at
-- Dies zwingt Benutzer, sich neu anzumelden und ein neues JWT mit der korrekten Rolle zu erhalten
UPDATE auth.users
SET updated_at = now()
WHERE id IN (SELECT id FROM profiles);
