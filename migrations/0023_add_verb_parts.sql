-- Past tense and past participle of a verb, as JSON: {"past": "took", "participle": "taken"}.
ALTER TABLE vocabulary_entries ADD COLUMN verb_parts TEXT NOT NULL DEFAULT '';
