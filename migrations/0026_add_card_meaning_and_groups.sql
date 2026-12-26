ALTER TABLE vocabulary_entries ADD COLUMN meaning_vi TEXT NOT NULL DEFAULT '';
ALTER TABLE vocabulary_entries ADD COLUMN group_name TEXT NOT NULL DEFAULT '';
ALTER TABLE vocabulary_entries ADD COLUMN synonyms TEXT NOT NULL DEFAULT '';
ALTER TABLE vocabulary_entries ADD COLUMN antonyms TEXT NOT NULL DEFAULT '';
