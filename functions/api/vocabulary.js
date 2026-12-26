// Read only. Cards come from library/cards.json through scripts/sync_library.mjs.
const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8' };

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function normalizeExamples(value) {
  return String(value || '')
    .split(/\r?\n/)
    .map((item) => item.replace(/^\s*(?:[-*]|\d+[.)])\s*/, '').trim())
    .filter(Boolean);
}

function topicName(topic) {
  return ({ daily: 'Daily', greetings: 'Conversation', work: 'Work', travel: 'Travel', other: 'Other' })[topic] || 'Other';
}

function parseJson(value, fallback) {
  try {
    return JSON.parse(value) ?? fallback;
  } catch {
    return fallback;
  }
}

const imageUrl = (key) => `/api/vocabulary-image?key=${encodeURIComponent(key)}`;

function toClientItem(row) {
  const extraImages = parseJson(row.images, []);
  const imageKeys = extraImages.length ? extraImages : [row.image_key || 'placeholder-1.png'];
  const captions = parseJson(row.captions, {});
  return {
    id: row.id,
    word: row.word,
    definition: row.definition,
    pronunciation: row.pronunciation,
    meaning: row.meaning_vi || '',
    group: row.group_name || '',
    synonyms: parseJson(row.synonyms, []),
    antonyms: parseJson(row.antonyms, []),
    example: normalizeExamples(row.example).join('\n'),
    examples: normalizeExamples(row.example),
    topic: row.topic,
    topicName: topicName(row.topic),
    notes: row.usage_note || '',
    senses: parseJson(row.senses, []),
    forms: parseJson(row.forms, {}),
    verbParts: parseJson(row.verb_parts, null),
    related: parseJson(row.related, []),
    note: row.note || '',
    seeAlso: parseJson(row.see_also, []),
    source: row.source || 'user',
    imageUrl: imageUrl(imageKeys[0]),
    imageUrls: imageKeys.map(imageUrl),
    captions: imageKeys.map((key) => captions[key] || ''),
    createdAt: row.created_at,
    familyRoot: row.family_root || '',
    isFamilyRoot: Boolean(row.is_family_root),
  };
}

export async function onRequestGet({ env, request }) {
  if (!env.DB) return json({ error: 'The D1 database binding is not configured.' }, 503);
  const scope = new URL(request.url).searchParams.get('scope') === 'all' ? 'all' : 'user';
  const sourceFilter = scope === 'all' ? "entry.source IN ('user', 'system')" : "entry.source = 'user'";
  const result = await env.DB.prepare(`
    SELECT entry.id, entry.word, entry.definition, entry.pronunciation, entry.example, entry.topic, entry.image_key, entry.created_at, entry.usage_note, entry.source,
      entry.senses, entry.forms, entry.related, entry.note, entry.see_also, entry.images, entry.verb_parts, entry.captions,
      entry.meaning_vi, entry.group_name, entry.synonyms, entry.antonyms,
      CASE WHEN entry.is_family_root = 1 OR EXISTS (
        SELECT 1 FROM word_relations AS root_relation
        WHERE root_relation.source_word_id = entry.id
          AND root_relation.relation_type IN ('family', 'suffix', 'prefix')
      ) THEN 1 ELSE 0 END AS is_family_root,
      (
        SELECT root.word
        FROM word_relations AS relation
        JOIN vocabulary_entries AS root ON root.id = relation.source_word_id
        WHERE relation.target_word_id = entry.id
          AND relation.relation_type IN ('family', 'suffix', 'prefix')
        LIMIT 1
      ) AS family_root
    FROM vocabulary_entries AS entry
    WHERE ${sourceFilter}
      AND entry.word <> ''
    ORDER BY entry.created_at DESC
  `).all();
  return json({ items: (result.results || []).map(toClientItem) });
}
