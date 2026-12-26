-- Words people want to see in the Library. The curator reads these when drafting new cards.
CREATE TABLE word_notes (
  id TEXT PRIMARY KEY NOT NULL,
  word TEXT NOT NULL,
  sentence TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
