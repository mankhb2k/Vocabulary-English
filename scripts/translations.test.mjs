import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import assert from 'node:assert/strict';
import test from 'node:test';
import { onRequestGet, onRequestPost } from '../functions/api/translations.js';

const database = new DatabaseSync(':memory:');
for (const name of ['0010_create_translation_entries', '0025_add_translation_direction']) {
  database.exec(readFileSync(new URL(`../migrations/${name}.sql`, import.meta.url), 'utf8'));
}
const env = {
  GOOGLE_TRANSLATE_KEY: 'test-key',
  DB: { prepare: (sql) => {
    const statement = (values = []) => ({
      bind: (...next) => statement(next),
      first: async () => database.prepare(sql).get(...values),
      all: async () => ({ results: database.prepare(sql).all(...values) }),
    });
    return statement();
  } },
};

// Stands in for Google, and records what was sent to it.
const calls = [];
let reply = () => new Response(JSON.stringify({ data: { translations: [{ translatedText: 'Xin chào' }] } }));
globalThis.fetch = async (url, options) => { calls.push({ url, headers: options.headers, body: JSON.parse(options.body) }); return reply(); };

const post = async (body) => {
  const response = await onRequestPost({ env, request: new Request('https://example.test/api/translations', { method: 'POST', body: JSON.stringify(body) }) });
  return { status: response.status, ...(await response.json()) };
};

test('a translation goes to Google in the chosen direction and is saved with it', async () => {
  const saved = await post({ sourceText: 'Hello', direction: 'en-vi' });
  assert.equal(saved.status, 201);
  assert.equal(saved.item.translatedText, 'Xin chào');
  assert.equal(saved.item.direction, 'en-vi');
  assert.deepEqual(calls.at(-1).body, { q: 'Hello', source: 'en', target: 'vi', format: 'text' });
  assert.equal(calls.at(-1).headers['x-goog-api-key'], 'test-key');
  assert.ok(!calls.at(-1).url.includes('test-key'));
  const history = await (await onRequestGet({ env, request: new Request('https://example.test/api/translations') })).json();
  assert.equal(history.items[0].direction, 'en-vi');
});

test('bad input is refused before Google is called', async () => {
  const before = calls.length;
  assert.equal((await post({ sourceText: '  ' })).status, 400);
  assert.equal((await post({ sourceText: 'a', direction: 'fr-en' })).status, 400);
  assert.equal((await post({ sourceText: 'a'.repeat(5001) })).status, 400);
  assert.equal(calls.length, before);
});

test('a used-up quota is reported without saving anything', async () => {
  reply = () => new Response(JSON.stringify({ error: { message: 'Daily Limit Exceeded' } }), { status: 403 });
  const count = () => database.prepare('SELECT COUNT(*) AS n FROM translation_entries').get().n;
  const before = count();
  const failed = await post({ sourceText: 'Hello', direction: 'en-vi' });
  assert.equal(failed.status, 429);
  assert.match(failed.error, /daily translation limit/i);
  assert.equal(count(), before);
});
