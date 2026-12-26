import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { onRequestGet } from '../functions/api/vocabulary.js';
import { cardFromDatabase, matchedWord, matchesQuery } from '../src/lib/vocabulary.js';
import { toRow } from './sync_library.mjs';

const source = JSON.parse(readFileSync(new URL('../library/cards.json', import.meta.url), 'utf8'));

// Runs the stored rows through the real API handler, then through the app's card mapping.
async function load(rows) {
  const env = { DB: { prepare: () => ({ all: async () => ({ results: rows }) }) } };
  const response = await onRequestGet({ env, request: new Request('https://example.test/api/vocabulary?scope=all') });
  return (await response.json()).items.map(cardFromDatabase);
}

const cards = await load(source.map(toRow));
const card = (word) => cards.find((item) => item.english === word);
const found = (query) => cards.filter((item) => matchesQuery(item, query)).map((item) => item.english);

test('structured content reaches the app unchanged', () => {
  source.forEach((expected) => {
    const actual = card(expected.word);
    assert.deepEqual(actual.senses, expected.senses);
    assert.deepEqual(actual.forms, expected.forms);
    assert.deepEqual(actual.related, expected.related);
    assert.equal(actual.notes, expected.note);
  });
});

test('every image reaches the app, cover first', () => {
  source.forEach((expected) => {
    const actual = card(expected.word);
    const urls = expected.images.map((key) => `/api/vocabulary-image?key=${encodeURIComponent(key)}`);
    assert.deepEqual(actual.imageUrls, urls);
    assert.equal(actual.imageUrl, urls[0]);
  });
});

test('search finds a card by a word form or a derived word', () => {
  assert.ok(found('appeared').includes('appear'));
  assert.ok(found('capability').includes('capable'));
  assert.equal(matchedWord(card('capable'), 'capability'), 'capability');
  assert.equal(matchedWord(card('capable'), 'capa'), '');
});

test('the part-of-speech filter ignores derived words', () => {
  assert.deepEqual(card('capable').partsOfSpeech, ['Adjective']);
});

test('a card saved from Add word still shows its definition and examples', async () => {
  const [plain] = await load([{ id: '1', word: 'resilient', definition: 'Adjective: able to recover.', example: 'A.\nB.', image_key: 'x', source: 'user' }]);
  assert.deepEqual(plain.senses, []);
  assert.deepEqual(plain.partsOfSpeech, ['Adjective']);
  assert.deepEqual(plain.examples, ['A.', 'B.']);
  assert.equal(plain.notes, '');
  assert.deepEqual(plain.imageUrls, ['/api/vocabulary-image?key=x']);
});
