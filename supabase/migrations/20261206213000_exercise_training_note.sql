-- Eigene Notiz pro Übung fürs Training ("nächste Woche mehr probieren").
-- Getrennt von exercises.notes (Aufwärmgewicht, "pro Seite" usw.). Rein additiv.
alter table public.exercises add column if not exists training_note text;
