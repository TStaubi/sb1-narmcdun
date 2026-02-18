/*
  # Detaillierte Service-Informationen hinzufügen

  ## Übersicht
  Erweitert die services-Tabelle um detaillierte Informationen für jede Therapieform.

  ## Änderungen
  
  ### Neue Spalten für services
  - `detailed_description` (text) - Ausführliche Beschreibung
  - `benefits` (text array) - Liste der Vorteile
  - `indications` (text array) - Anwendungsgebiete
  - `typical_duration` (text) - Typische Behandlungsdauer
  - `image_url` (text) - Bild-URL für die Therapieform
  
  ## Daten
  - Aktualisiert alle bestehenden Services mit detaillierten Informationen
*/

-- Füge neue Spalten zur services-Tabelle hinzu
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'services' AND column_name = 'detailed_description'
  ) THEN
    ALTER TABLE services ADD COLUMN detailed_description text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'services' AND column_name = 'benefits'
  ) THEN
    ALTER TABLE services ADD COLUMN benefits text[];
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'services' AND column_name = 'indications'
  ) THEN
    ALTER TABLE services ADD COLUMN indications text[];
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'services' AND column_name = 'typical_duration'
  ) THEN
    ALTER TABLE services ADD COLUMN typical_duration text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'services' AND column_name = 'image_url'
  ) THEN
    ALTER TABLE services ADD COLUMN image_url text;
  END IF;
END $$;

-- Aktualisiere bestehende Services mit detaillierten Informationen

-- Physiotherapie/KG
UPDATE services
SET 
  detailed_description = 'Die Krankengymnastik (Physiotherapie) ist eine der wichtigsten Behandlungsformen in der physikalischen Medizin. Sie umfasst aktive und passive Therapieformen zur Verbesserung der Beweglichkeit, Kraft und Koordination. Durch gezielte Übungen und manuelle Techniken werden Funktionsstörungen behandelt und die Selbstheilungskräfte des Körpers aktiviert.',
  benefits = ARRAY[
    'Schmerzlinderung bei akuten und chronischen Beschwerden',
    'Verbesserung der Beweglichkeit und Gelenkfunktion',
    'Stärkung der Muskulatur',
    'Förderung der Durchblutung und des Stoffwechsels',
    'Wiederherstellung der Alltagsfunktionen'
  ],
  indications = ARRAY[
    'Rückenschmerzen und Wirbelsäulenprobleme',
    'Gelenkerkrankungen (Arthrose, Arthritis)',
    'Nach Operationen und Verletzungen',
    'Haltungsschäden und Fehlstellungen',
    'Neurologische Erkrankungen',
    'Atemwegserkrankungen'
  ],
  typical_duration = '20-30 Minuten',
  image_url = 'https://images.pexels.com/photos/5794069/pexels-photo-5794069.jpeg'
WHERE slug = 'physiotherapie-kg';

-- Manuelle Therapie
UPDATE services
SET 
  detailed_description = 'Die Manuelle Therapie ist eine spezialisierte Form der Physiotherapie, die sich auf die Behandlung von Funktionsstörungen des Bewegungsapparates konzentriert. Mit gezielten Handgriffen werden Blockaden gelöst, Schmerzen gelindert und die Beweglichkeit verbessert. Diese Behandlungsform erfordert eine spezielle Weiterbildung und ist besonders effektiv bei Gelenkproblemen.',
  benefits = ARRAY[
    'Lösung von Gelenkblockaden',
    'Schmerzreduktion durch sanfte Mobilisation',
    'Verbesserung der Gelenkbeweglichkeit',
    'Muskelentspannung und Faszienlockerung',
    'Optimierung der Gelenkfunktion'
  ],
  indications = ARRAY[
    'Gelenkblockaden (z.B. ISG-Blockade)',
    'Bewegungseinschränkungen der Wirbelsäule',
    'Kopfschmerzen durch Nackenverspannungen',
    'Kiefergelenksprobleme (CMD)',
    'Nach Bandscheibenvorfällen',
    'Arthrose und Gelenkverschleiß'
  ],
  typical_duration = '30-40 Minuten',
  image_url = 'https://images.pexels.com/photos/5794040/pexels-photo-5794040.jpeg'
WHERE slug = 'manuelle-therapie';

-- KG-Gerät/Sensomotorik
UPDATE services
SET 
  detailed_description = 'Die gerätegestützte Krankengymnastik kombiniert gezieltes Training an medizinischen Trainingsgeräten mit sensomotorischen Übungen. Dabei werden Kraft, Ausdauer, Koordination und Körperwahrnehmung systematisch verbessert. Diese Therapieform ist besonders effektiv zur Rehabilitation nach Verletzungen und zur Prävention von Beschwerden.',
  benefits = ARRAY[
    'Gezielter Muskelaufbau an spezifischen Geräten',
    'Verbesserung der Koordination und Balance',
    'Steigerung der propriozeptiven Fähigkeiten',
    'Individuell angepasste Trainingsintensität',
    'Vorbeugung von Verletzungen'
  ],
  indications = ARRAY[
    'Muskelschwäche nach Verletzungen',
    'Rehabilitation nach Operationen',
    'Koordinationsstörungen',
    'Sturzprophylaxe bei älteren Patienten',
    'Instabile Gelenke',
    'Leistungsoptimierung im Sport'
  ],
  typical_duration = '60 Minuten',
  image_url = 'https://images.pexels.com/photos/6111618/pexels-photo-6111618.jpeg'
WHERE slug = 'kg-geraet-sensomotorik';

-- Bobath/KG-Neuro
UPDATE services
SET 
  detailed_description = 'Das Bobath-Konzept ist eine spezielle Behandlungsform für Patienten mit neurologischen Erkrankungen. Es basiert auf der Fähigkeit des Gehirns zur Plastizität und zielt darauf ab, gestörte Bewegungsmuster zu normalisieren und neue Bewegungsstrategien zu entwickeln. Die Therapie wird individuell an die Bedürfnisse jedes Patienten angepasst.',
  benefits = ARRAY[
    'Verbesserung der Bewegungskontrolle',
    'Reduktion pathologischer Bewegungsmuster',
    'Förderung der Alltagskompetenz',
    'Verbesserung der Körperwahrnehmung',
    'Steigerung der Selbstständigkeit'
  ],
  indications = ARRAY[
    'Schlaganfall (Apoplex)',
    'Multiple Sklerose',
    'Parkinson-Erkrankung',
    'Schädel-Hirn-Trauma',
    'Querschnittslähmung',
    'Cerebralparese'
  ],
  typical_duration = '30-45 Minuten',
  image_url = 'https://images.pexels.com/photos/5793957/pexels-photo-5793957.jpeg'
WHERE slug = 'bobath-kg-neuro';

-- Manuelle Lymphdrainage
UPDATE services
SET 
  detailed_description = 'Die Manuelle Lymphdrainage ist eine sanfte Massagetechnik zur Entstauung geschwollener Körperregionen. Mit speziellen Grifftechniken wird der Abtransport von Gewebeflüssigkeit angeregt und das Lymphsystem aktiviert. In Kombination mit Kompressionstherapie ist sie besonders wirksam bei Lymphödemen und Schwellungen.',
  benefits = ARRAY[
    'Abschwellung von Ödemen',
    'Aktivierung des Lymphsystems',
    'Schmerzlinderung bei Schwellungen',
    'Verbesserung der Wundheilung',
    'Entspannung und Stressabbau'
  ],
  indications = ARRAY[
    'Lymphödeme (primär und sekundär)',
    'Schwellungen nach Operationen',
    'Lipödeme',
    'Venöse Erkrankungen',
    'Nach Krebsbehandlungen',
    'Schwellungen nach Verletzungen'
  ],
  typical_duration = '45-60 Minuten',
  image_url = 'https://images.pexels.com/photos/3997993/pexels-photo-3997993.jpeg'
WHERE slug = 'lymphdrainage-kompression';

-- Sportphysiotherapie
UPDATE services
SET 
  detailed_description = 'Die Sportphysiotherapie ist auf die Behandlung und Prävention von Sportverletzungen spezialisiert. Sie kombiniert therapeutische Maßnahmen mit sportartspezifischem Training, um eine schnelle und sichere Rückkehr zum Sport zu ermöglichen. Dabei werden modernste Behandlungsmethoden und Trainingstechniken eingesetzt.',
  benefits = ARRAY[
    'Schnellere Rehabilitation nach Sportverletzungen',
    'Optimierung der sportlichen Leistung',
    'Prävention von Verletzungen',
    'Sportartspezifisches Training',
    'Verbesserung der Bewegungsqualität'
  ],
  indications = ARRAY[
    'Muskelverletzungen (Zerrungen, Faserrisse)',
    'Bänderverletzungen',
    'Sehnenverletzungen (Tendinopathien)',
    'Knochenbrüche',
    'Überlastungsschäden',
    'Leistungsoptimierung'
  ],
  typical_duration = '30-60 Minuten',
  image_url = 'https://images.pexels.com/photos/6111617/pexels-photo-6111617.jpeg'
WHERE slug = 'sportphysiotherapie';

-- Kinesio Taping
UPDATE services
SET 
  detailed_description = 'Kinesio-Taping nutzt elastische, selbstklebende Bänder zur Unterstützung von Muskeln und Gelenken ohne die Bewegungsfreiheit einzuschränken. Das Tape hebt die Haut minimal an, verbessert die Durchblutung und den Lymphfluss und kann Schmerzen reduzieren. Es kann mehrere Tage getragen werden und ist wasserfest.',
  benefits = ARRAY[
    'Schmerzreduktion ohne Bewegungseinschränkung',
    'Verbesserung der Muskelfunktion',
    'Unterstützung der Lymphdrainage',
    'Förderung der Durchblutung',
    '24h-Wirkung über mehrere Tage'
  ],
  indications = ARRAY[
    'Muskelschmerzen und Verspannungen',
    'Sportverletzungen',
    'Gelenkinstabilitäten',
    'Schwellungen und Hämatome',
    'Haltungskorrektur',
    'Unterstützung bei Rehabilitation'
  ],
  typical_duration = '15-20 Minuten',
  image_url = 'https://images.pexels.com/photos/6111382/pexels-photo-6111382.jpeg'
WHERE slug = 'kinesio-taping';

-- Klassisches Tape
UPDATE services
SET 
  detailed_description = 'Das klassische medizinische Tape (Sport-Tape) ist ein unelastisches, stabilisierendes Tape, das zur akuten Gelenkstabilisierung eingesetzt wird. Es wird vor allem im Sport zur Verletzungsprävention und zur funktionellen Unterstützung verwendet. Die feste Wickeltechnik schränkt gezielt bestimmte Bewegungen ein und schützt so verletzte Strukturen.',
  benefits = ARRAY[
    'Maximale Gelenkstabilisierung',
    'Verletzungsprävention im Sport',
    'Entlastung verletzter Strukturen',
    'Sofortige Wirkung',
    'Präzise Bewegungslimitierung'
  ],
  indications = ARRAY[
    'Akute Gelenkverletzungen',
    'Bänderinstabilitäten',
    'Sportliche Belastungen',
    'Verletzungsprävention',
    'Nach Bandverletzungen',
    'Wettkampfvorbereitung'
  ],
  typical_duration = '15-20 Minuten',
  image_url = 'https://images.pexels.com/photos/6111388/pexels-photo-6111388.jpeg'
WHERE slug = 'klassisches-tape';

-- LNB-Schmerztherapie
UPDATE services
SET 
  detailed_description = 'Die Liebscher & Bracht (LNB) Schmerztherapie ist ein ganzheitliches Behandlungskonzept zur nachhaltigen Schmerzbefreiung. Sie basiert auf der Erkenntnis, dass die meisten Schmerzen durch muskulär-fasziale Überspannungen entstehen. Mit speziellen Druckpunkt-Techniken (Osteopressur) und individuellen Dehnübungen werden Schmerzen oft bereits in der ersten Behandlung deutlich reduziert.',
  benefits = ARRAY[
    'Schnelle Schmerzreduktion (oft in erster Sitzung)',
    'Nachhaltige Behandlung der Schmerzursache',
    'Eigenübungen für zu Hause',
    'Ohne Medikamente und Operationen',
    'Ganzheitlicher Behandlungsansatz'
  ],
  indications = ARRAY[
    'Chronische Rückenschmerzen',
    'Nackenschmerzen und Migräne',
    'Knieschmerzen und Arthrose',
    'Hüft- und Leistenschmerzen',
    'Schulterschmerzen',
    'Fersensporn und Fußschmerzen'
  ],
  typical_duration = '45-60 Minuten',
  image_url = 'https://images.pexels.com/photos/5794064/pexels-photo-5794064.jpeg'
WHERE slug = 'lnb-schmerztherapie';

-- Osteopathische Techniken
UPDATE services
SET 
  detailed_description = 'Osteopathische Techniken behandeln den Körper als Einheit und suchen nach der Ursache von Beschwerden. Durch sanfte manuelle Techniken werden Blockaden und Spannungen im gesamten Körper gelöst. Die Behandlung umfasst das parietale (Bewegungsapparat), viszerale (Organe) und craniosacrale System und aktiviert die Selbstheilungskräfte des Körpers.',
  benefits = ARRAY[
    'Ganzheitliche Behandlung des gesamten Körpers',
    'Behandlung der Ursache statt nur der Symptome',
    'Sanfte, nicht-invasive Techniken',
    'Aktivierung der Selbstheilung',
    'Für alle Altersgruppen geeignet'
  ],
  indications = ARRAY[
    'Chronische Schmerzsyndrome',
    'Kopfschmerzen und Migräne',
    'Verdauungsprobleme',
    'Chronische Entzündungen',
    'Bewegungseinschränkungen',
    'Stress und Erschöpfung'
  ],
  typical_duration = '45-60 Minuten',
  image_url = 'https://images.pexels.com/photos/5793953/pexels-photo-5793953.jpeg'
WHERE slug = 'osteopathische-techniken';

-- TRX-Training
UPDATE services
SET 
  detailed_description = 'TRX (Total Body Resistance Exercise) ist ein hocheffektives Schlingentraining, das mit dem eigenen Körpergewicht arbeitet. Die verstellbaren Gurte ermöglichen ein funktionelles Ganzkörpertraining, das Kraft, Stabilität, Flexibilität und Koordination verbessert. Jede Übung trainiert gleichzeitig mehrere Muskelgruppen und die Core-Stabilität.',
  benefits = ARRAY[
    'Ganzkörpertraining mit einem Gerät',
    'Core-Training bei jeder Übung',
    'Verbesserung von Kraft und Stabilität',
    'Gelenkschonend und funktionell',
    'Für alle Fitnesslevel geeignet'
  ],
  indications = ARRAY[
    'Allgemeine Fitness und Kraftaufbau',
    'Core-Stabilität und Rumpfkraft',
    'Funktionelles Training',
    'Rehabilitation nach Verletzungen',
    'Prävention von Rückenschmerzen',
    'Leistungssteigerung im Sport'
  ],
  typical_duration = '45-60 Minuten',
  image_url = 'https://images.pexels.com/photos/4162487/pexels-photo-4162487.jpeg'
WHERE slug = 'trx-training';

-- Funktional Training
UPDATE services
SET 
  detailed_description = 'Funktionelles Training orientiert sich an natürlichen Bewegungsmustern des Alltags und Sports. Statt isolierte Muskeln zu trainieren, werden komplexe Bewegungsabläufe geübt, die mehrere Muskelgruppen und Gelenke gleichzeitig beanspruchen. Dies verbessert nicht nur die Kraft, sondern auch Koordination, Balance und Bewegungsqualität im Alltag.',
  benefits = ARRAY[
    'Alltagstaugliche Bewegungsverbesserung',
    'Training komplexer Bewegungsmuster',
    'Verbesserung von Koordination und Balance',
    'Effizientes Ganzkörpertraining',
    'Verletzungsprävention'
  ],
  indications = ARRAY[
    'Verbesserung der Alltagsfitness',
    'Sturzprophylaxe',
    'Sportliche Leistungssteigerung',
    'Rehabilitation nach Verletzungen',
    'Rückenprobleme',
    'Allgemeine Fitness'
  ],
  typical_duration = '45-60 Minuten',
  image_url = 'https://images.pexels.com/photos/4162449/pexels-photo-4162449.jpeg'
WHERE slug = 'funktional-training';

-- Rip Trainer
UPDATE services
SET 
  detailed_description = 'Der Rip Trainer ist ein innovatives Trainingsgerät, das Rotationsbewegungen mit variablem Widerstand ermöglicht. Das Training verbessert besonders die Rumpfkraft, Rotationskraft und Core-Stabilität. Diese Fähigkeiten sind essentiell für viele Sportarten und Alltagsbewegungen, werden aber beim traditionellen Training oft vernachlässigt.',
  benefits = ARRAY[
    'Verbesserung der Rotationskraft',
    'Starke Core-Stabilität',
    'Funktionelles Kraft-Ausdauer-Training',
    'Sportartspezifisches Training',
    'Verletzungsprävention für die Wirbelsäule'
  ],
  indications = ARRAY[
    'Verbesserung der Rumpfkraft',
    'Training für Rotationssportarten',
    'Core-Stabilität',
    'Rückenschmerzen',
    'Leistungssteigerung',
    'Funktionelles Training'
  ],
  typical_duration = '30-45 Minuten',
  image_url = 'https://images.pexels.com/photos/4162492/pexels-photo-4162492.jpeg'
WHERE slug = 'rip-trainer';

-- Lang- & Kurzhantel
UPDATE services
SET 
  detailed_description = 'Das Training mit freien Gewichten (Lang- und Kurzhanteln) ist die Grundlage des klassischen Krafttrainings. Im Gegensatz zu Maschinen werden bei freien Gewichten auch stabilisierende Muskelgruppen trainiert. Das Training verbessert nicht nur die Maximalkraft, sondern auch die intramuskuläre Koordination und ist essentiell für Muskelaufbau und Kraftzuwachs.',
  benefits = ARRAY[
    'Gezielter Muskelaufbau',
    'Verbesserung der Maximalkraft',
    'Training stabilisierender Muskulatur',
    'Vielseitige Übungsauswahl',
    'Optimierung der Bewegungskoordination'
  ],
  indications = ARRAY[
    'Muskelaufbau',
    'Kraftsteigerung',
    'Leistungssport',
    'Rehabilitation nach Muskelschwund',
    'Osteoporose-Prävention',
    'Allgemeine Fitness'
  ],
  typical_duration = '45-60 Minuten',
  image_url = 'https://images.pexels.com/photos/4162451/pexels-photo-4162451.jpeg'
WHERE slug = 'lang-kurzhantel';

-- Galileo Training
UPDATE services
SET 
  detailed_description = 'Das Galileo-Vibrationstraining nutzt seitenalternierende Vibrationen, die eine Wippbewegung erzeugen und dadurch natürliche Reflexe auslösen. Die schnellen Muskelkontraktionen (bis zu 25 mal pro Sekunde) führen zu einem hocheffizienten Training von Kraft, Koordination und Knochendichte. Besonders effektiv ist das Training für ältere Menschen und in der Rehabilitation.',
  benefits = ARRAY[
    'Hocheffizientes Muskeltraining',
    'Verbesserung der Knochendichte',
    'Förderung der Durchblutung',
    'Verbesserung von Balance und Koordination',
    'Zeiteffizientes Training (10-15 Min.)'
  ],
  indications = ARRAY[
    'Osteoporose-Prävention',
    'Sturzprophylaxe',
    'Muskelschwäche',
    'Durchblutungsstörungen',
    'Rehabilitation',
    'Leistungssteigerung'
  ],
  typical_duration = '10-20 Minuten',
  image_url = 'https://images.pexels.com/photos/6111384/pexels-photo-6111384.jpeg'
WHERE slug = 'galileo-training';

-- Faszien & Flossing
UPDATE services
SET 
  detailed_description = 'Faszientraining und Flossing sind moderne Behandlungsmethoden zur Verbesserung der Gewebequalität und Beweglichkeit. Mit speziellen Rollen und Bällen werden die Faszien (Bindegewebe) bearbeitet und verklebte Strukturen gelöst. Flossing nutzt elastische Bänder zur gezielten Kompression, um Durchblutung und Beweglichkeit zu verbessern.',
  benefits = ARRAY[
    'Lösung von Verklebungen im Bindegewebe',
    'Verbesserung der Beweglichkeit',
    'Schmerzreduktion bei muskulären Beschwerden',
    'Förderung der Regeneration',
    'Verbesserung der Gewebequalität'
  ],
  indications = ARRAY[
    'Bewegungseinschränkungen',
    'Muskuläre Verspannungen',
    'Nach intensivem Training',
    'Chronische Schmerzen',
    'Narbengewebe',
    'Verbesserung der Flexibilität'
  ],
  typical_duration = '30-45 Minuten',
  image_url = 'https://images.pexels.com/photos/4498606/pexels-photo-4498606.jpeg'
WHERE slug = 'faszien-flossing';
