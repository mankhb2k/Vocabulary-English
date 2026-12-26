const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8' };
const MAX_SOURCE_LENGTH = 5000;
const MAX_HISTORY_ITEMS = 500;
const DEFAULT_HISTORY_PAGE_SIZE = 30;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function dateTimeForDatabase(value) {
  const input = String(value || '');
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(input)
    ? `${input.replace(' ', 'T')}Z`
    : input;
  const timestamp = Date.parse(normalized);
  if (!Number.isFinite(timestamp)) return null;
  return new Date(timestamp).toISOString().slice(0, 19).replace('T', ' ');
}

const TRANSLATE_URL = 'https://translation.googleapis.com/language/translate/v2';
const DIRECTIONS = { 'vi-en': { source: 'vi', target: 'en' }, 'en-vi': { source: 'en', target: 'vi' } };

// The key goes in a header so it never appears in a URL or a log line.
async function googleTranslate(key, text, direction) {
  let response;
  try {
    response = await fetch(TRANSLATE_URL, {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({ q: text, ...DIRECTIONS[direction], format: 'text' }),
    });
  } catch {
    return { error: 'Google Translate could not be reached.', status: 502 };
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const limited = response.status === 429 || /limit|quota/i.test(payload?.error?.message || '');
    return limited
      ? { error: 'The daily translation limit has been reached. Please try again tomorrow.', status: 429 }
      : { error: 'Google Translate rejected the request.', status: 502 };
  }
  const translated = String(payload?.data?.translations?.[0]?.translatedText || '').trim();
  return translated ? { translated } : { error: 'Google Translate returned an empty translation.', status: 502 };
}

function itemFromRow(row) {
  return {
    id: row.id,
    sourceText: row.source_text,
    translatedText: row.translated_text,
    direction: row.direction || 'vi-en',
    createdAt: row.created_at,
  };
}

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ error: 'The D1 database binding is not configured.' }, 503);

  const url = new URL(request.url);
  if (url.searchParams.get('group') === 'days') {
    const clientOffset = Number.parseInt(url.searchParams.get('offsetMinutes') || '0', 10);
    if (!Number.isInteger(clientOffset) || Math.abs(clientOffset) > 840) return json({ error: 'The time zone offset is invalid.' }, 400);
    const offset = -clientOffset;
    const sign = offset >= 0 ? '+' : '-';
    const absoluteOffset = Math.abs(offset);
    const modifier = `${sign}${String(Math.floor(absoluteOffset / 60)).padStart(2, '0')}:${String(absoluteOffset % 60).padStart(2, '0')}`;
    const result = await env.DB.prepare(`
      WITH ranked AS (
        SELECT
          date(created_at, ?1) AS local_day,
          source_text,
          translated_text,
          created_at,
          ROW_NUMBER() OVER (
            PARTITION BY date(created_at, ?1)
            ORDER BY created_at DESC, rowid DESC
          ) AS row_number
        FROM translation_entries
      )
      SELECT
        local_day AS day,
        COUNT(*) AS count,
        MAX(created_at) AS latest_at,
        MAX(CASE WHEN row_number = 1 THEN source_text END) AS latest_source,
        MAX(CASE WHEN row_number = 1 THEN translated_text END) AS latest_translation
      FROM ranked
      GROUP BY local_day
      ORDER BY local_day DESC
      LIMIT 1000
    `).bind(modifier).all();
    return json({ days: result.results || [] });
  }

  const fromParam = url.searchParams.get('from');
  const toParam = url.searchParams.get('to');
  if (Boolean(fromParam) !== Boolean(toParam)) return json({ error: 'Both date range values are required.' }, 400);

  const limit = Math.max(1, Math.min(Number.parseInt(url.searchParams.get('limit') || `${DEFAULT_HISTORY_PAGE_SIZE}`, 10) || DEFAULT_HISTORY_PAGE_SIZE, MAX_HISTORY_ITEMS));
  if (fromParam && toParam) {
    const from = dateTimeForDatabase(fromParam);
    const to = dateTimeForDatabase(toParam);
    if (!from || !to || from >= to) return json({ error: 'The date range is invalid.' }, 400);
    const result = await env.DB.prepare(`
      SELECT id, source_text, translated_text, direction, created_at
      FROM translation_entries
      WHERE created_at >= ?1 AND created_at < ?2
      ORDER BY created_at DESC, rowid DESC
      LIMIT ?3
    `).bind(from, to, limit).all();
    return json({ items: (result.results || []).map(itemFromRow) });
  }

  const before = url.searchParams.get('before');
  const beforeId = url.searchParams.get('beforeId');
  if (Boolean(before) !== Boolean(beforeId)) return json({ error: 'Both pagination cursor values are required.' }, 400);
  const cursorTime = before ? dateTimeForDatabase(before) : null;
  if (before && !cursorTime) return json({ error: 'The pagination cursor is invalid.' }, 400);

  const queryLimit = limit + 1;
  const result = before
    ? await env.DB.prepare(`
        SELECT id, source_text, translated_text, direction, created_at
        FROM translation_entries
        WHERE created_at < ?1 OR (created_at = ?1 AND id < ?2)
        ORDER BY created_at DESC, id DESC
        LIMIT ?3
      `).bind(cursorTime, beforeId, queryLimit).all()
    : await env.DB.prepare(`
        SELECT id, source_text, translated_text, direction, created_at
        FROM translation_entries
        ORDER BY created_at DESC, id DESC
        LIMIT ?1
      `).bind(queryLimit).all();
  const rows = result.results || [];
  const hasMore = rows.length > limit;
  const pageRows = rows.slice(0, limit);
  const oldest = pageRows.at(-1);
  return json({
    items: pageRows.map(itemFromRow),
    hasMore,
    nextCursor: hasMore && oldest ? { createdAt: oldest.created_at, id: oldest.id } : null,
  });
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: 'The D1 database binding is not configured.' }, 503);
  if (!env.GOOGLE_TRANSLATE_KEY) {
    return json({ error: 'Translation is not configured yet. Add GOOGLE_TRANSLATE_KEY to the Cloudflare environment.' }, 503);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'The translation request is invalid.' }, 400);
  }

  const sourceText = String(body?.sourceText || '').trim();
  const direction = String(body?.direction || 'vi-en');
  if (!Object.hasOwn(DIRECTIONS, direction)) return json({ error: 'The translation direction is invalid.' }, 400);
  if (!sourceText) return json({ error: 'Enter some text to translate.' }, 400);
  if (sourceText.length > MAX_SOURCE_LENGTH) return json({ error: `Keep the source text under ${MAX_SOURCE_LENGTH} characters.` }, 400);

  const result = await googleTranslate(env.GOOGLE_TRANSLATE_KEY, sourceText, direction);
  if (result.error) return json({ error: result.error }, result.status);

  const row = await env.DB.prepare(`
    INSERT INTO translation_entries (id, source_text, translated_text, direction)
    VALUES (?1, ?2, ?3, ?4)
    RETURNING id, source_text, translated_text, direction, created_at
  `).bind(crypto.randomUUID(), sourceText, result.translated, direction).first();

  return json({ item: itemFromRow(row) }, 201);
}

export async function onRequestDelete({ request, env }) {
  if (!env.DB) return json({ error: 'The D1 database binding is not configured.' }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'The delete request is invalid.' }, 400);
  }
  const id = String(body?.id || '').trim();
  if (!id) return json({ error: 'A translation ID is required.' }, 400);

  const deleted = await env.DB.prepare(
    'DELETE FROM translation_entries WHERE id = ?1 RETURNING id',
  ).bind(id).first();
  if (!deleted) return json({ error: 'Translation not found.' }, 404);
  return json({ ok: true, id: deleted.id });
}
