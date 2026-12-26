import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { validateLibrary } from './validate_library.mjs';

const card = (overrides = {}) => ({
  id: 'id-1',
  word: 'empty',
  pronunciation: '/ˈempti/',
  meaning: 'trống rỗng',
  group: 'Describing things',
  topic: 'other',
  images: ['vocabulary/empty/a.webp'],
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
  const errors = validateLibrary([card({ senses, forms: { verb: ['emptied'] }, verbParts: { past: 'emptied', participle: 'emptied' } })]);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /Its emptiness is obvious/);
});

test('a form group needs a sense with that part of speech', () => {
  hasError([card({ forms: { noun: ['empties'] } })], 'không có nghĩa thuộc loại từ này');
  hasError([card({ forms: ['emptied'] })], 'chia nhóm');
});

test('a note phrase must use the word of the card', () => {
  assert.deepEqual(validateLibrary([card({ note: 'on an empty stomach — khi bụng đói\nMột lưu ý chung.' })]), []);
  hasError([card({ note: 'on a full stomach — khi no' })], 'note: cụm từ');
});

test('a definition cannot start with a part-of-speech label', () => {
  const senses = [{ ...card().senses[0], definition: 'Adjective: having nothing inside.' }];
  hasError([card({ senses })], 'nhãn loại từ');
});

test('a word with its own card cannot also be a related word', () => {
  const emptiness = card({ id: 'id-2', word: 'emptiness', images: ['vocabulary/emptiness/a.webp'], related: [], forms: {}, senses: [{ pos: 'noun', definition: 'the state of being empty.', examples: ['emptiness one', 'emptiness two', 'emptiness three'] }] });
  hasError([card(), emptiness], 'đã có thẻ riêng');
});

test('a slashed pronunciation is required, an image is not', () => {
  assert.deepEqual(validateLibrary([card({ images: [], topic: 'daily' })]), []);
  hasError([card({ pronunciation: 'EM-pee' })], 'phiên âm');
  hasError([card({ meaning: '' })], 'thiếu meaning');
  hasError([card({ group: 'Misc' })], 'group không hợp lệ');
  hasError([card({ synonyms: ['vacant'], antonyms: ['vacant'] })], 'vừa đồng nghĩa vừa trái nghĩa');
});

test('a verb card states its past tense and past participle', () => {
  const senses = [{ pos: 'verb', definition: 'to remove everything.', examples: ['Empty it.', 'He emptied it.', 'Empty the bin.'] }];
  const verb = (verbParts) => card({ senses, forms: { verb: ['empties', 'emptied', 'emptying'] }, related: [], verbParts });
  assert.deepEqual(validateLibrary([verb({ past: 'emptied', participle: 'emptied' })]), []);
  hasError([verb(undefined)], 'thiếu verbParts');
  hasError([verb({ past: 'emptied' })], 'thiếu participle');
  hasError([verb({ past: 'empt', participle: 'emptied' })], 'không có trong forms.verb');
});

test('a separable phrasal verb may have its object in the middle', () => {
  const phrasal = (example) => card({
    word: 'turn off', images: [], related: [], forms: { verb: ['turns off', 'turned off'] }, verbParts: { past: 'turned off', participle: 'turned off' },
    senses: [{ pos: 'verb', definition: 'to stop a machine.', examples: ['Turn off the light.', 'Turn the light off.', example] }],
  });
  assert.deepEqual(validateLibrary([phrasal('I turned it off.')]), []);
  hasError([phrasal('Turn left. Then drive off.')], 'ví dụ không chứa');
});

test('a card holds at most five images, all in the folder of its word', () => {
  const images = [1, 2, 3, 4, 5].map((number) => `vocabulary/empty/${number}.webp`);
  assert.deepEqual(validateLibrary([card({ images })]), []);
  hasError([card({ images: [...images, 'vocabulary/empty/6.webp'] })], 'tối đa 5 ảnh');
  hasError([card({ images: ['vocabulary/bridge/a.webp'] })], 'ảnh phải nằm trong');
});

test('a caption belongs to an image of the card and uses the word', () => {
  const [key] = card().images;
  assert.deepEqual(validateLibrary([card({ captions: { [key]: 'an empty glass bottle' } })]), []);
  hasError([card({ captions: { 'vocabulary/empty/other.webp': 'an empty glass bottle' } })], 'không có ảnh');
  hasError([card({ captions: { [key]: 'an empty bottle.' } })], '3 đến 7 từ');
  hasError([card({ captions: { [key]: 'a full glass bottle' } })], 'câu mô tả không chứa');
});

test('the real library file passes', () => {
  const cards = JSON.parse(readFileSync(new URL('../library/cards.json', import.meta.url), 'utf8'));
  assert.deepEqual(validateLibrary(cards), []);
});
