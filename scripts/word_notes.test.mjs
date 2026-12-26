import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import assert from 'node:assert/strict';
import test from 'node:test';
import * as notes from '../functions/api/word-notes.js';
import * as vocabulary from '../functions/api/vocabulary.js';
import { findCard } from '../src/lib/vocabulary.js';

// The real table from the migration, behind the few D1 methods the handler uses.
function database() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(new URL('../migrations/0022_create_word_notes.sql', import.meta.url), 'utf8'));
  return {
    prepare(sql) {
      let values = [];
      const statement = {
        bind(...args) { values = args; return statement; },
        async first() { return sqlite.prepare(sql).get(...values) ?? null; },
        async all() { return { results: sqlite.prepare(sql).all(...values) }; },
      };
      return statement;
    },
  };
}

async function call(env, handler, body) {
  const request = new Request('https://example.test/api/word-notes', body === undefined ? undefined : { method: 'POST', body: JSON.stringify(body) });
  const response = await handler({ env, request });
  return { status: response.status, ...(await response.json()) };
}

test('a note can be saved, listed and deleted', async () => {
  const env = { DB: database() };
  const saved = await call(env, notes.onRequestPost, { word: '  take   a break ', sentence: 'Let us take a break.' });
  assert.equal(saved.status, 201);
  assert.equal(saved.item.word, 'take a break');
  assert.deepEqual((await call(env, notes.onRequestGet)).items, [saved.item]);
  assert.equal((await call(env, notes.onRequestDelete, { id: saved.item.id })).status, 200);
  assert.deepEqual((await call(env, notes.onRequestGet)).items, []);
  assert.equal((await call(env, notes.onRequestDelete, { id: saved.item.id })).status, 404);
});

test('a note needs a word, and long text is cut', async () => {
  const env = { DB: database() };
  for (const body of [{}, { word: '   ' }, { word: 5 }, null]) assert.equal((await call(env, notes.onRequestPost, body)).status, 400);
  const saved = await call(env, notes.onRequestPost, { word: 'a'.repeat(300), sentence: 'b'.repeat(900) });
  assert.equal(saved.item.word.length, 120);
  assert.equal(saved.item.sentence.length, 500);
});

test('the note list has an upper limit', async () => {
  const env = { DB: database() };
  for (let index = 0; index < 500; index += 1) await call(env, notes.onRequestPost, { word: `word ${index}` });
  assert.equal((await call(env, notes.onRequestPost, { word: 'one too many' })).status, 409);
});

test('cards can no longer be written through the API', () => {
  assert.deepEqual(Object.keys(vocabulary), ['onRequestGet']);
});

test('a noted word is matched to the card that already covers it', () => {
  const cards = [{ english: 'capable', forms: {}, related: [{ word: 'capability' }] }, { english: 'bridge', forms: { verb: ['bridged'] }, related: [] }];
  assert.equal(findCard(cards, ' Capable ').english, 'capable');
  assert.equal(findCard(cards, 'capability').english, 'capable');
  assert.equal(findCard(cards, 'bridged').english, 'bridge');
  assert.equal(findCard(cards, 'cap'), null);
  assert.equal(findCard(cards, ''), null);
});
