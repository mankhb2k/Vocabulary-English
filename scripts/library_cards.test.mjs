import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { onRequestGet } from '../functions/api/vocabulary.js';
import { cardFromDatabase, findCard, matchedWord, matchesQuery, verbRows } from '../src/lib/vocabulary.js';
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
    assert.deepEqual(actual.verbParts, expected.verbParts ?? null);
    assert.deepEqual(actual.related, expected.related);
    assert.equal(actual.notes, expected.note);
    assert.equal(actual.meaning, expected.meaning);
    assert.equal(actual.group, expected.group);
    assert.deepEqual(actual.synonyms, expected.synonyms);
    assert.deepEqual(actual.antonyms, expected.antonyms);
  });
});

test('every image reaches the app, cover first', () => {
  source.forEach((expected) => {
    const actual = card(expected.word);
    // A card without a picture yet shows the placeholder.
    const keys = expected.images.length ? expected.images : ['placeholder-1.png'];
    const urls = keys.map((key) => `/api/vocabulary-image?key=${encodeURIComponent(key)}`);
    assert.deepEqual(actual.imageUrls, urls);
    assert.equal(actual.imageUrl, urls[0]);
  });
});

test('a caption stays with its image when the images are reordered', async () => {
  const sample = { ...source[0], images: ['vocabulary/x/a.webp', 'vocabulary/x/b.webp'], captions: { 'vocabulary/x/b.webp': 'the second picture only' } };
  const [swapped] = await load([toRow({ ...sample, images: [...sample.images].reverse() })]);
  const [kept] = await load([toRow(sample)]);
  assert.deepEqual(kept.captions, ['', 'the second picture only']);
  assert.deepEqual(swapped.captions, ['the second picture only', '']);
  assert.ok(matchesQuery(kept, 'second picture'));
});

test('search finds a card by a word form or a derived word', () => {
  assert.ok(found('appeared').includes('appear'));
  assert.ok(found('capability').includes('capable'));
  assert.equal(matchedWord(card('capable'), 'capability'), 'capability');
  assert.equal(matchedWord(card('capable'), 'capa'), '');
});

test('a phrase written in a note finds its card', () => {
  assert.ok(found('get home').includes('get'));
  assert.ok(found('think about').includes('think'));
  assert.equal(findCard(cards, 'think about').english, 'think');
  assert.equal(findCard(cards, 'make a mistake').english, 'make');
  // A phrase with a card of its own wins over the same line in the base card.
  assert.equal(findCard(cards, 'get along with').english, 'get along with');
  assert.equal(findCard(cards, 'get home').english, 'get');
});

test('search finds a card by its Vietnamese meaning', () => {
  assert.ok(found('chăm sóc').includes('look after'));
});

test('past and past participle are shown apart from the other forms', () => {
  assert.deepEqual(verbRows(card('take').forms.verb, card('take').verbParts), [['Past', ['took']], ['Past participle', ['taken']], ['Verb', ['takes', 'taking']]]);
  assert.deepEqual(verbRows(card('be').forms.verb, card('be').verbParts), [['Past', ['was / were']], ['Past participle', ['been']], ['Verb', ['am', 'is', 'are', 'being']]]);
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
