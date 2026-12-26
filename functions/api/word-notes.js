const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8' };
const MAX_WORD = 120;
const MAX_SENTENCE = 500;
// The API has no sign-in, so keep the list from growing without limit.
const MAX_NOTES = 500;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

const clean = (value, maxLength) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, maxLength) : '');
const toClientItem = (row) => ({ id: row.id, word: row.word, sentence: row.sentence, createdAt: row.created_at });
const noDatabase = () => json({ error: 'The D1 database binding is not configured.' }, 503);

async function readBody(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export async function onRequestGet({ env }) {
  if (!env.DB) return noDatabase();
  const result = await env.DB.prepare(`
    SELECT id, word, sentence, created_at
    FROM word_notes
    ORDER BY created_at DESC, rowid DESC
    LIMIT ${MAX_NOTES}
  `).all();
  return json({ items: (result.results || []).map(toClientItem) });
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return noDatabase();
  const body = await readBody(request);
  const word = clean(body?.word, MAX_WORD);
  const sentence = clean(body?.sentence, MAX_SENTENCE);
  if (!word) return json({ error: 'A word or phrase is required.' }, 400);

  const count = await env.DB.prepare('SELECT COUNT(*) AS total FROM word_notes').first();
  if (count.total >= MAX_NOTES) return json({ error: 'The note list is full. Delete some notes first.' }, 409);

  const row = await env.DB.prepare(`
    INSERT INTO word_notes (id, word, sentence)
    VALUES (?1, ?2, ?3)
    RETURNING id, word, sentence, created_at
  `).bind(crypto.randomUUID(), word, sentence).first();
  return json({ item: toClientItem(row) }, 201);
}

export async function onRequestDelete({ request, env }) {
  if (!env.DB) return noDatabase();
  const id = clean((await readBody(request))?.id, 120);
  if (!id) return json({ error: 'A note ID is required.' }, 400);
  const deleted = await env.DB.prepare('DELETE FROM word_notes WHERE id = ?1 RETURNING id').bind(id).first();
  if (!deleted) return json({ error: 'Note not found.' }, 404);
  return json({ ok: true, id: deleted.id });
}
