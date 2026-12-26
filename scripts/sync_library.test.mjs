import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { exampleList, partsOfSpeech } from '../src/lib/vocabulary.js';
import { toRow, toSql } from './sync_library.mjs';

const cards = JSON.parse(readFileSync(new URL('../library/cards.json', import.meta.url), 'utf8'));

test('the current web app reads the same parts of speech as the card senses', () => {
  cards.forEach((card) => {
    const expected = [...new Set(card.senses.map((sense) => sense.pos))].sort();
    const actual = partsOfSpeech(toRow(card).definition).map((name) => name.toLowerCase()).sort();
    assert.deepEqual(actual, expected, card.word);
  });
});

test('no example is cut off by the limit of the current API', () => {
  cards.forEach((card) => assert.ok(exampleList(toRow(card).example).length <= 8, card.word));
});

test('quotes are escaped in the generated SQL', () => {
  const card = { ...cards[0], note: "it's" };
  assert.match(toSql([card]), /'it''s'/);
});
