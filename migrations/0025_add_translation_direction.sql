-- 'vi-en' or 'en-vi'. Rows saved before this column were all Vietnamese to English.
ALTER TABLE translation_entries ADD COLUMN direction TEXT NOT NULL DEFAULT 'vi-en';
