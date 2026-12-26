import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { areAlike, buildDeck, canPractise, fillSentence, filterCards, isCorrect, normalizeWord, pickDistractors, toggleWord, wordSet } from '../src/lib/practice.js';

const library = JSON.parse(fs.readFileSync(new URL('../library/cards.json', import.meta.url), 'utf8'));
const cards = (Array.isArray(library) ? library : library.cards).map((card) => ({
  ...card,
  english: card.word,
  partsOfSpeech: [...new Set(card.senses.map((sense) => sense.pos[0].toUpperCase() + sense.pos.slice(1)))],
  synonyms: card.synonyms || [],
  antonyms: card.antonyms || [],
}));
const byWord = (word) => cards.find((card) => card.english === word);

// A repeatable random source, so a failure can be run again.
function seeded(seed) {
  let state = seed;
  return () => { state = (state * 48271) % 2147483647; return state / 2147483647; };
}

test('every card can be asked by meaning and in a sentence, or is skipped', () => {
  for (const card of cards) {
    assert.ok(canPractise('meaning', card), card.english);
    const fill = fillSentence(card, seeded(3));
    if (fill) assert.match(fill.sentence, /_____/, card.english);
  }
  const skipped = cards.filter((card) => !canPractise('fill', card));
  assert.ok(skipped.length < 20, skipped.map((card) => card.english).join(', '));
});

test('a blanked sentence does not show the word or its forms', () => {
  const fill = fillSentence({ english: 'go', forms: { verb: ['went', 'goes'] }, senses: [{ examples: ['I go where she goes.'] }] });
  assert.equal(fill.sentence, 'I _____ where she _____.');
  assert.equal(fillSentence({ english: 'go', forms: { verb: ['went'] }, senses: [{ examples: ['We went home.'] }] }).sentence, 'We _____ home.');
});

test('a word inside another word or a contraction is not blanked', () => {
  assert.equal(fillSentence({ english: 'can', forms: {}, senses: [{ examples: ["I can't scan it."] }] }), null);
});

test('wrong choices are never another right answer', () => {
  const random = seeded(7);
  for (const card of cards) {
    const options = pickDistractors(card, cards, 3, random);
    assert.equal(options.length, 3, card.english);
    assert.equal(new Set(options).size, 3, card.english);
    for (const option of options) assert.ok(!areAlike(card, byWord(option)), `${card.english} / ${option}`);
  }
});

test('synonym questions keep every listed answer and add only unrelated words', () => {
  const chosen = cards.filter((card) => canPractise('relations', card));
  const deck = buildDeck('relations', chosen, cards, { random: seeded(11), size: chosen.length });
  for (const question of deck) {
    const { card } = question;
    const listed = new Set([...card.synonyms, ...card.antonyms].map(normalizeWord));
    for (const option of question.options) {
      if (!question.answer.includes(option)) assert.ok(!listed.has(normalizeWord(option)), `${card.english}: ${option}`);
    }
    assert.ok(question.options.length > question.answer.length, card.english);
    assert.ok(isCorrect('relations', question, [...question.answer].reverse()), card.english);
    assert.ok(!isCorrect('relations', question, question.options), card.english);
  }
});

test('a deck asks cards not seen recently first', () => {
  const pool = cards.slice(0, 15);
  const recent = pool.slice(0, 10).map((card) => card.english);
  const deck = buildDeck('spelling', pool, cards, { recent, random: seeded(5) });
  assert.equal(deck.length, 10);
  for (const card of pool.slice(10)) assert.ok(deck.some((question) => question.card === card), card.english);
});

test('spelling ignores case, spaces and curly apostrophes', () => {
  assert.ok(isCorrect('spelling', { card: { english: "o'clock" } }, '  O’Clock '));
  assert.ok(!isCorrect('spelling', { card: { english: 'their' } }, 'there'));
});

test('learned marks from the old Hard words page still count and can be removed one at a time', () => {
  const saved = ['anyone / anybody', 'Although'];
  assert.ok(wordSet(saved).has('anybody'));
  assert.ok(wordSet(saved).has('although'));
  assert.deepEqual(toggleWord(saved, 'anyone'), ['anybody', 'Although']);
  assert.deepEqual(toggleWord(saved, 'although'), ['anyone / anybody']);
  assert.deepEqual(toggleWord(saved, 'but'), [...saved, 'but']);
});

test('cards are filtered by learning status and stars', () => {
  const learned = wordSet(['big']);
  const pool = [byWord('big'), byWord('can')];
  assert.deepEqual(filterCards(pool, {}, learned, new Set()).map((card) => card.english), ['can']);
  assert.deepEqual(filterCards(pool, { status: 'learned' }, learned, new Set()).map((card) => card.english), ['big']);
  assert.deepEqual(filterCards(pool, { status: 'all', starredOnly: true }, learned, wordSet(['can'])).map((card) => card.english), ['can']);
});
