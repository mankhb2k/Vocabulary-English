-- Short English phrase for each picture, as JSON: {"<image key>": "waiting for the bus"}.
ALTER TABLE vocabulary_entries ADD COLUMN captions TEXT NOT NULL DEFAULT '';
