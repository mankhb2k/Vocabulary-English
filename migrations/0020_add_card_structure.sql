-- Structured card content, filled from library/cards.json by scripts/sync_library.mjs.
-- definition, example and usage_note stay as plain-text copies for the current web app.
ALTER TABLE vocabulary_entries ADD COLUMN senses TEXT NOT NULL DEFAULT '[]';
ALTER TABLE vocabulary_entries ADD COLUMN forms TEXT NOT NULL DEFAULT '{}';
ALTER TABLE vocabulary_entries ADD COLUMN related TEXT NOT NULL DEFAULT '[]';
ALTER TABLE vocabulary_entries ADD COLUMN note TEXT NOT NULL DEFAULT '';
ALTER TABLE vocabulary_entries ADD COLUMN see_also TEXT NOT NULL DEFAULT '[]';
