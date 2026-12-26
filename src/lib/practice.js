// Question building for the Practice page. No React or browser APIs here, so node can test it.

export const DECK_SIZE = 10;

export const PRACTICE_MODES = [
  { id: 'meaning', title: 'Meaning', text: 'Choose the English word that matches the Vietnamese meaning.' },
  { id: 'fill', title: 'Fill in the blank', text: 'Complete a real sentence with the right word.' },
  { id: 'spelling', title: 'Listen and spell', text: 'Listen to the word, then type it.' },
  { id: 'pronunciation', title: 'Pronunciation coach', text: 'Say each word into your microphone and get AI feedback.' },
  { id: 'relations', title: 'Synonyms and antonyms', text: 'Select all the words that mean the same or the opposite.' },
];

export function normalizeWord(value) {
  return String(value || '').replace(/[’‘]/g, "'").trim().replace(/\s+/g, ' ').toLowerCase();
}

export function shuffle(items, random = Math.random) {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [next[index], next[other]] = [next[other], next[index]];
  }
  return next;
}

// Saved marks may come from the old Hard words page, where one entry could be "anyone / anybody".
const entryParts = (entry) => String(entry).split('/').map(normalizeWord).filter(Boolean);

export function wordSet(entries) {
  return new Set(entries.flatMap(entryParts));
}

export function toggleWord(entries, word) {
  const needle = normalizeWord(word);
  if (!wordSet(entries).has(needle)) return [...entries, word];
  return entries.flatMap((entry) => {
    if (!entryParts(entry).includes(needle)) return [entry];
    return String(entry).split('/').map((part) => part.trim()).filter((part) => part && normalizeWord(part) !== needle);
  });
}

export function filterCards(cards, { group = 'all', type = 'all', topic = 'all', status = 'unlearned', starredOnly = false }, learned, starred) {
  return cards.filter((card) => {
    const word = normalizeWord(card.english);
    return (group === 'all' || card.group === group)
      && (type === 'all' || card.partsOfSpeech.includes(type))
      && (topic === 'all' || card.topic === topic)
      && (status === 'all' || learned.has(word) === (status === 'learned'))
      && (!starredOnly || starred.has(word));
  });
}

export function cardExamples(card) {
  const fromSenses = (card.senses || []).flatMap((sense) => sense.examples || []);
  return fromSenses.length ? fromSenses : card.examples || [];
}

const names = (card) => [card.english, ...(card.synonyms || [])].map(normalizeWord);

const meaningParts = (card) => String(card.meaning || '').replace(/\([^)]*\)/g, '')
  .split(/[;,/]/).map(normalizeWord).filter(Boolean);

// Two cards that could both be a right answer: listed as synonyms, or sharing a Vietnamese meaning.
export function areAlike(first, second) {
  const firstNames = new Set(names(first));
  if (names(second).some((word) => firstNames.has(word))) return true;
  const firstMeanings = new Set(meaningParts(first));
  return meaningParts(second).some((part) => firstMeanings.has(part));
}

const samePartOfSpeech = (first, second) => second.partsOfSpeech.some((name) => first.partsOfSpeech.includes(name));

// Wrong choices come from the closest cards first: same group and part of speech, then same part of speech.
export function pickDistractors(card, pool, count = 3, random = Math.random) {
  const tiers = [[], [], []];
  for (const other of pool) {
    if (areAlike(card, other)) continue;
    const tier = !samePartOfSpeech(card, other) ? 2 : other.group === card.group ? 0 : 1;
    tiers[tier].push(other);
  }
  const picked = [];
  for (const other of tiers.flatMap((tier) => shuffle(tier, random))) {
    if (picked.length === count) break;
    if (!picked.some((item) => areAlike(item, other))) picked.push(other);
  }
  return picked.map((item) => item.english);
}

function wordPattern(words) {
  const body = [...words].sort((a, b) => b.length - a.length)
    .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’]/g, "['’]"))
    .join('|');
  // Not inside another word, a hyphenated word or a "n't" contraction.
  return new RegExp(`(?<![A-Za-z-])(?:${body})(?![A-Za-z-]|['’]t\\b)`, 'gi');
}

// An example with the word blanked. Sentences with the headword itself are preferred over other forms.
export function fillSentence(card, random = Math.random) {
  const variants = [card.english, ...Object.values(card.forms || {}).flat()].filter(Boolean);
  const examples = cardExamples(card);
  const withHeadword = examples.filter((example) => example.search(wordPattern([card.english])) >= 0);
  const usable = withHeadword.length ? withHeadword : examples.filter((example) => example.search(wordPattern(variants)) >= 0);
  if (!usable.length) return null;
  const example = usable[Math.floor(random() * usable.length)];
  return { sentence: example.replace(wordPattern(variants), '_____'), example };
}

const hasRelations = (card) => Boolean(card.synonyms?.length || card.antonyms?.length);

function relationQuestion(card, pool, random) {
  const types = ['synonyms', 'antonyms'].filter((type) => card[type]?.length);
  const type = types[Math.floor(random() * types.length)];
  const answer = [...new Set(card[type])];
  const answers = new Set(answer.map(normalizeWord));

  // Never offer a word as wrong when it is close to the card or to one of the right answers.
  const excluded = new Set([card.english, ...Object.values(card.forms || {}).flat(), ...card.synonyms, ...card.antonyms].map(normalizeWord));
  const unrelated = [];
  for (const other of pool) {
    if (areAlike(card, other)) [other.english, ...other.synonyms, ...other.antonyms].forEach((word) => excluded.add(normalizeWord(word)));
    else if (names(other).some((word) => answers.has(word))) names(other).forEach((word) => excluded.add(word));
    else unrelated.push(other);
  }

  const ordered = [
    ...shuffle(unrelated.filter((other) => samePartOfSpeech(card, other)), random),
    ...shuffle(unrelated.filter((other) => !samePartOfSpeech(card, other)), random),
  ];
  const distractors = new Map();
  for (const other of ordered) {
    if (distractors.size >= 4) break;
    const word = shuffle(other[type] || [], random).find((item) => !excluded.has(normalizeWord(item)) && !distractors.has(normalizeWord(item)));
    if (word) distractors.set(normalizeWord(word), word);
  }
  return { card, relationType: type, answer, options: shuffle([...answer, ...distractors.values()], random) };
}

export function canPractise(mode, card) {
  if (mode === 'meaning') return Boolean(card.meaning);
  if (mode === 'fill') return Boolean(fillSentence(card));
  if (mode === 'relations') return hasRelations(card);
  return true;
}

function buildQuestion(mode, card, pool, random) {
  if (mode === 'relations') return relationQuestion(card, pool, random);
  const question = { card, answer: card.english };
  if (mode === 'meaning' || mode === 'fill') question.options = shuffle([card.english, ...pickDistractors(card, pool, 3, random)], random);
  if (mode === 'fill') Object.assign(question, fillSentence(card, random));
  return question;
}

// Cards not asked recently come first. `pool` is the whole library, used for the wrong choices.
export function buildDeck(mode, cards, pool, { recent = [], random = Math.random, size = DECK_SIZE } = {}) {
  const asked = new Set(recent);
  const candidates = cards.filter((card) => canPractise(mode, card));
  return [
    ...shuffle(candidates.filter((card) => !asked.has(card.english)), random),
    ...shuffle(candidates.filter((card) => asked.has(card.english)), random),
  ].slice(0, size).map((card) => buildQuestion(mode, card, pool, random));
}

export function isCorrect(mode, question, answer) {
  if (mode === 'spelling') return normalizeWord(answer) === normalizeWord(question.card.english);
  if (mode === 'relations') {
    const chosen = new Set((answer || []).map(normalizeWord));
    return chosen.size === question.answer.length && question.answer.every((word) => chosen.has(normalizeWord(word)));
  }
  return answer === question.answer;
}
