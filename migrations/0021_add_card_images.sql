-- Up to five illustrations per card. image_key stays as the cover (the first of the list).
ALTER TABLE vocabulary_entries ADD COLUMN images TEXT NOT NULL DEFAULT '[]';
