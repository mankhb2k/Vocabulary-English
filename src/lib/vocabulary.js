export const PLACEHOLDER_IMAGE = '/api/vocabulary-image?key=placeholder-1.png';

// Curated cards carry senses, forms and related words. Cards saved from Add word only
// have the plain-text definition and examples.
export function cardFromDatabase(item) {
  const senses = Array.isArray(item.senses) ? item.senses : [];
  return {
    id: item.id,
    english: item.word,
    definition: item.definition || 'A word added to your personal vocabulary.',
    notes: senses.length ? item.note || '' : item.notes || '',
    topic: item.topic || 'other',
    pronunciation: item.pronunciation || '',
    meaning: item.meaning || '',
    group: item.group || '',
    synonyms: item.synonyms || [],
    antonyms: item.antonyms || [],
    examples: exampleList(item.examples || item.example),
    senses,
    forms: item.forms || {},
    verbParts: item.verbParts || null,
    related: item.related || [],
    seeAlso: item.seeAlso || [],
    partsOfSpeech: senses.length ? sensePartsOfSpeech(senses) : partsOfSpeech(item.definition),
    imageUrl: item.imageUrl,
    imageUrls: item.imageUrls || (item.imageUrl ? [item.imageUrl] : []),
    captions: item.captions || [],
  };
}

function sensePartsOfSpeech(senses) {
  const found = new Set(senses.map((sense) => sense.pos));
  return PARTS_OF_SPEECH.filter((name) => found.has(name.toLowerCase()));
}

// The English side of each "phrase — meaning" note line, without its "+ V" or "sb/sth" slot.
function notePhrases(card) {
  return (card.notes || '').split('\n').filter((line) => line.includes(' — ')).map((line) => line.split(' — ')[0]
    .split(/ \+ | \(| → | \/ |…/)[0]
    .replace(/(\s+(sth|sb|something|someone))+\s*$/i, '')
    .trim()).filter(Boolean);
}

function otherWords(card) {
  return [...Object.values(card.forms).flat(), ...card.related.map((item) => item.word), ...notePhrases(card)];
}

// Past and past participle get their own rows; the verb row keeps the remaining forms.
export function verbRows(forms, parts) {
  if (!parts) return [['Verb', forms]];
  const listed = `${parts.past} / ${parts.participle}`.split('/').map((value) => value.trim().toLowerCase());
  const rest = forms.filter((form) => !listed.includes(form.toLowerCase()));
  return [['Past', [parts.past]], ['Past participle', [parts.participle]], ...(rest.length ? [['Verb', rest]] : [])];
}

export function matchesQuery(card, query) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return [card.english, card.definition, card.meaning || '', ...otherWords(card), ...(card.captions || [])].some((value) => value.toLowerCase().includes(needle));
}

// The card that already covers a word: by its headword, a word form or a derived word.
export function findCard(cards, word) {
  const needle = word.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!needle) return null;
  return cards.find((card) => card.english.toLowerCase() === needle)
    || cards.find((card) => otherWords(card).some((other) => other.toLowerCase() === needle))
    || null;
}

// The word form or derived word that made a card match, when its headword did not.
export function matchedWord(card, query) {
  const needle = query.trim().toLowerCase();
  if (!needle || card.english.toLowerCase().includes(needle)) return '';
  return otherWords(card).find((word) => word.toLowerCase().includes(needle)) || '';
}

export function exampleList(value) {
  const values = Array.isArray(value) ? value : String(value || '').split(/\r?\n/);
  return values.flatMap((item) => String(item || '').split(/\r?\n/))
    .map((item) => item.replace(/^\s*(?:[-*]|\d+[.)])\s*/, '').trim()).filter(Boolean);
}

export function exampleText(card) {
  return exampleList(card.examples?.length ? card.examples : card.example);
}

export function definitionLines(value) {
  const labels = /^(Noun|Verb|Adjective|Adverb|Pronoun|Preposition|Conjunction|Interjection|Determiner|Phrase|Phrasal verb):\s*(.*)$/i;
  return String(value || '').replace(/\r\n/g, '\n').replace(/\s+(?=(Noun|Verb|Adjective|Adverb|Pronoun|Preposition|Conjunction|Interjection|Determiner|Phrase|Phrasal verb):)/gi, '\n')
    .split(/\n+/).map((line) => line.trim()).filter(Boolean).map((line) => {
      const match = line.match(labels);
      return match ? { label: `${match[1]}:`, text: match[2] } : { label: '', text: line };
    });
}

export const PARTS_OF_SPEECH = ['Noun', 'Verb', 'Adjective', 'Adverb', 'Pronoun', 'Preposition', 'Conjunction', 'Interjection', 'Determiner', 'Phrasal verb', 'Phrase'];

// Reads the "Noun:" or "(Noun)" labels written inside a definition.
export function partsOfSpeech(definition) {
  const names = PARTS_OF_SPEECH.join('|');
  const matches = String(definition || '').matchAll(new RegExp(`\\b(${names})\\s*:|\\((${names})\\)`, 'gi'));
  const found = new Set([...matches].map((match) => (match[1] || match[2]).toLowerCase()));
  return PARTS_OF_SPEECH.filter((name) => found.has(name.toLowerCase()));
}

export async function apiJson(url, options) {
  const response = await fetch(url, options);
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error('The API returned HTML instead of JSON. Run the app with Cloudflare Pages dev to use local API functions.');
  }
  if (!response.ok) throw new Error(payload.error || 'Something went wrong. Please try again.');
  return payload;
}

export function topicLabel(topic) {
  return ({ daily: 'Daily', greetings: 'Conversation', work: 'Work', travel: 'Travel' })[topic] || 'Other';
}

export function uniqueCards(cards) {
  return [...new Map(cards.map((card) => [card.english.toLowerCase(), card])).values()];
}
