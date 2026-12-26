import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { validateLibrary } from './validate_library.mjs';

const card = (overrides = {}) => ({
  id: 'id-1',
  word: 'empty',
  pronunciation: '/ˈempti/',
  topic: 'other',
  image: 'vocabulary/a.webp',
  senses: [{ pos: 'adjective', definition: 'having nothing inside.', examples: ['The box is empty.', 'An empty room.', 'The street was empty.'] }],
  forms: { adjective: ['emptier'] },
  related: [{ word: 'emptiness', pos: 'noun', definition: 'the state of being empty.', example: 'The emptiness felt strange.' }],
  note: '',
  seeAlso: [],
  ...overrides,
});

const hasError = (cards, fragment) => assert.ok(validateLibrary(cards).some((error) => error.includes(fragment)), `thiếu lỗi "${fragment}"`);

test('a complete card passes', () => {
  assert.deepEqual(validateLibrary([card()]), []);
});

test('the same word cannot have two cards', () => {
  hasError([card(), card({ id: 'id-2', word: 'Empty' })], 'trùng từ');
});

test('every sense needs an example', () => {
  const senses = [...card().senses, { pos: 'verb', definition: 'to remove everything.', examples: [] }];
  hasError([card({ senses })], 'thiếu ví dụ');
});

test('an example must contain the word or one of its forms as a whole word', () => {
  const senses = [{ pos: 'verb', definition: 'to remove everything.', examples: ['He emptied it.', 'Empty it now.', 'Its emptiness is obvious.'] }];
  const errors = validateLibrary([card({ senses, forms: { verb: ['emptied'] } })]);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /Its emptiness is obvious/);
});

test('a form group needs a sense with that part of speech', () => {
  hasError([card({ forms: { noun: ['empties'] } })], 'không có nghĩa thuộc loại từ này');
  hasError([card({ forms: ['emptied'] })], 'chia nhóm');
});

test('a definition cannot start with a part-of-speech label', () => {
  const senses = [{ ...card().senses[0], definition: 'Adjective: having nothing inside.' }];
  hasError([card({ senses })], 'nhãn loại từ');
});

test('a word with its own card cannot also be a related word', () => {
  const emptiness = card({ id: 'id-2', word: 'emptiness', related: [], forms: {}, senses: [{ pos: 'noun', definition: 'the state of being empty.', examples: ['emptiness one', 'emptiness two', 'emptiness three'] }] });
  hasError([card(), emptiness], 'đã có thẻ riêng');
});

test('an image and a slashed pronunciation are required', () => {
  hasError([card({ image: '' })], 'thiếu ảnh');
  hasError([card({ pronunciation: 'EM-pee' })], 'phiên âm');
});

test('the real library file passes', () => {
  const cards = JSON.parse(readFileSync(new URL('../library/cards.json', import.meta.url), 'utf8'));
  assert.deepEqual(validateLibrary(cards), []);
});
