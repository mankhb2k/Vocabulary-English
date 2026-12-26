// Kiểm tra library/cards.json theo chuẩn trong library/README.md.
// Dùng: node scripts/validate_library.mjs [--review [từ...]]
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const PARTS_OF_SPEECH = ['noun', 'verb', 'adjective', 'adverb', 'preposition', 'conjunction', 'pronoun', 'interjection', 'determiner'];
const TOPICS = ['daily', 'greetings', 'work', 'travel', 'other'];
export const FORM_GROUPS = { verb: 'Động từ', noun: 'Danh từ số nhiều', adjective: 'So sánh (tính từ)', adverb: 'So sánh (trạng từ)' };
export const MAX_IMAGES = 5;
// Nhóm để chọn phạm vi luyện tập.
export const GROUPS = [
  'Core verbs', 'Everyday verbs', 'Work and IT', 'Travel', 'Communication', 'Phrasal verbs', 'Thinking', 'Feelings and personality',
  'Describing things', 'Life, work and study', 'Time and degree', 'Linking words', 'Prepositions', 'Quantifiers and pronouns', 'Modal verbs', 'Conversation',
];
const POS_LABEL = new RegExp(`^\\s*\\(?(${PARTS_OF_SPEECH.join('|')})\\)?\\s*:`, 'i');

const text = (value) => (typeof value === 'string' ? value.trim() : '');
const list = (value) => (Array.isArray(value) ? value : []);
const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Mỗi từ là một thư mục trên R2: vocabulary/<slug>/...
export const slug = (word) => word.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// Cụm động từ tách được: "turn off" khớp cả "turn the light off" (chen tối đa 4 chữ sau động từ).
function phrasePattern(phrase) {
  const [first, ...rest] = phrase.split(' ').map(escape);
  return rest.length ? `${first}(?:\\s+[a-z'’-]+){0,4}?\\s+${rest.join('\\s+')}` : first;
}

function containsAny(sentence, words) {
  return words.some((word) => word && new RegExp(`(?<![a-z])${phrasePattern(word)}(?![a-z])`, 'i').test(sentence));
}

// Các đuôi thường gặp, đủ để nhận ra từ phái sinh trong câu ví dụ của nó.
function inflections(word) {
  const forms = [word, `${word}s`, `${word}es`, `${word}d`, `${word}ed`, `${word}ing`];
  if (word.endsWith('e')) forms.push(`${word.slice(0, -1)}ing`);
  if (word.endsWith('y')) forms.push(`${word.slice(0, -1)}ies`, `${word.slice(0, -1)}ied`);
  return forms;
}

export function validateLibrary(cards) {
  if (!Array.isArray(cards)) return ['cards.json phải là một mảng thẻ'];

  const errors = [];
  const words = cards.map((card) => text(card.word).toLowerCase());
  const seenIds = new Set();
  const seenWords = new Set();

  cards.forEach((card, index) => {
    const word = text(card.word);
    const name = word || `thẻ #${index + 1}`;
    const fail = (message) => errors.push(`${name}: ${message}`);

    if (!text(card.id)) fail('thiếu id');
    else if (seenIds.has(card.id)) fail('trùng id');
    seenIds.add(card.id);

    if (!word) fail('thiếu word');
    else if (seenWords.has(word.toLowerCase())) fail('trùng từ');
    seenWords.add(word.toLowerCase());

    if (!/^\/[^/]+\/$/.test(text(card.pronunciation))) fail('phiên âm phải có dạng /.../');
    if (!TOPICS.includes(card.topic)) fail(`topic không hợp lệ: ${card.topic}`);
    if (!text(card.meaning)) fail('thiếu meaning (nghĩa tiếng Việt ngắn)');
    if (!GROUPS.includes(card.group)) fail(`group không hợp lệ: ${card.group}`);
    const synonyms = list(card.synonyms).map((value) => text(value).toLowerCase());
    const antonyms = list(card.antonyms).map((value) => text(value).toLowerCase());
    [['synonyms', synonyms], ['antonyms', antonyms]].forEach(([key, values]) => {
      if (values.some((value) => !value || value === word.toLowerCase())) fail(`${key}: có mục rỗng hoặc trùng chính từ đó`);
      if (new Set(values).size !== values.length) fail(`${key}: bị lặp`);
    });
    synonyms.filter((value) => antonyms.includes(value)).forEach((value) => fail(`"${value}" vừa đồng nghĩa vừa trái nghĩa`));
    const images = list(card.images).map(text);
    if (images.length > MAX_IMAGES) fail(`tối đa ${MAX_IMAGES} ảnh, đang có ${images.length}`);
    if (new Set(images).size !== images.length) fail('ảnh bị lặp');
    const folder = `vocabulary/${slug(word)}/`;
    images.filter((key) => !(key.startsWith(folder) && /^[a-z0-9-]+\.(webp|jpg|png)$/.test(key.slice(folder.length))))
      .forEach((key) => fail(`ảnh phải nằm trong ${folder}: ${key}`));

    const senses = list(card.senses);

    const groups = card.forms ?? {};
    const forms = [];
    if (typeof groups !== 'object' || Array.isArray(groups)) fail('forms phải chia nhóm theo loại từ');
    else Object.entries(groups).forEach(([pos, values]) => {
      const where = `forms.${pos}`;
      if (!Object.hasOwn(FORM_GROUPS, pos)) fail(`${where}: nhóm không hợp lệ`);
      else if (!senses.some((sense) => sense.pos === pos)) fail(`${where}: thẻ không có nghĩa thuộc loại từ này`);
      const group = list(values).map(text);
      if (!group.length || group.some((form) => !form)) fail(`${where}: nhóm rỗng hoặc có mục rỗng`);
      if (new Set(group.map((form) => form.toLowerCase())).size !== group.length) fail(`${where}: bị lặp`);
      forms.push(...group);
    });

    // Thẻ có dạng động từ phải ghi rõ quá khứ và quá khứ phân từ.
    const parts = card.verbParts;
    if (groups.verb && !parts) fail('thiếu verbParts (quá khứ và quá khứ phân từ)');
    if (parts) {
      if (!groups.verb) fail('verbParts: thẻ không có dạng động từ');
      const known = [word, ...list(groups.verb)].map((form) => text(form).toLowerCase());
      ['past', 'participle'].forEach((key) => {
        const values = text(parts[key]).split('/').map((value) => value.trim().toLowerCase()).filter(Boolean);
        if (!values.length) fail(`verbParts: thiếu ${key}`);
        values.filter((value) => !known.includes(value)).forEach((value) => fail(`verbParts.${key}: "${value}" không có trong forms.verb`));
      });
    }

    // Câu mô tả gắn theo khóa ảnh, nên đổi thứ tự ảnh không làm lệch câu.
    Object.entries(card.captions ?? {}).forEach(([key, caption]) => {
      const phrase = text(caption);
      if (!images.includes(key)) fail(`captions: không có ảnh ${key}`);
      const size = phrase.split(/\s+/).length;
      if (size < 3 || size > 7 || phrase.endsWith('.')) fail(`captions: cần 3 đến 7 từ, không có dấu chấm: "${phrase}"`);
      else if (!containsAny(phrase, [word, ...forms])) fail(`captions: câu mô tả không chứa từ hoặc dạng của từ: "${phrase}"`);
    });

    if (!senses.length) fail('phải có ít nhất 1 nghĩa');
    let exampleCount = 0;
    senses.forEach((sense, senseIndex) => {
      const where = `nghĩa ${senseIndex + 1}`;
      if (!PARTS_OF_SPEECH.includes(sense.pos)) fail(`${where}: loại từ không hợp lệ: ${sense.pos}`);
      if (!text(sense.definition)) fail(`${where}: thiếu definition`);
      else if (POS_LABEL.test(sense.definition)) fail(`${where}: definition không được mở đầu bằng nhãn loại từ`);
      const examples = list(sense.examples).map(text).filter(Boolean);
      if (!examples.length) fail(`${where}: thiếu ví dụ`);
      exampleCount += examples.length;
      examples.forEach((example) => {
        if (POS_LABEL.test(example)) fail(`${where}: ví dụ không được mở đầu bằng nhãn loại từ: "${example}"`);
        if (!containsAny(example, [word, ...forms])) fail(`${where}: ví dụ không chứa từ hoặc dạng của từ: "${example}"`);
      });
    });
    if (exampleCount < 3) fail(`cần ít nhất 3 ví dụ, đang có ${exampleCount}`);

    // Mỗi dòng note dạng "cụm từ — nghĩa" phải là cụm đi với chính từ đó.
    text(card.note).split('\n').filter((line) => line.includes(' — ')).forEach((line) => {
      const phrase = line.split(' — ')[0];
      if (!containsAny(phrase, [word, ...forms])) fail(`note: cụm từ không chứa từ hoặc dạng của từ: "${phrase}"`);
    });

    list(card.related).forEach((related) => {
      const other = text(related.word);
      const where = `từ phái sinh "${other}"`;
      if (!other) { fail('từ phái sinh thiếu word'); return; }
      if (!PARTS_OF_SPEECH.includes(related.pos)) fail(`${where}: loại từ không hợp lệ: ${related.pos}`);
      if (!text(related.definition)) fail(`${where}: thiếu definition`);
      if (!containsAny(text(related.example), inflections(other.toLowerCase()))) fail(`${where}: ví dụ phải chứa từ này`);
      if (words.includes(other.toLowerCase())) fail(`${where}: đã có thẻ riêng, hãy dùng seeAlso`);
    });

    list(card.seeAlso).forEach((other) => {
      const target = text(other).toLowerCase();
      if (target === word.toLowerCase() || !words.includes(target)) fail(`seeAlso trỏ tới thẻ không có: ${other}`);
    });
  });

  return errors;
}

export function renderReview(cards, imageBase) {
  const sections = cards.map((card) => {
    const images = card.images.map((key) => `![${card.word}](${imageBase}${encodeURIComponent(key)})${card.captions?.[key] ? `\n_${card.captions[key]}_` : ''}`).join('\n') || '_Chưa có ảnh._';
    const lines = [`## ${card.word}  ${card.pronunciation}`, '', card.meaning, '', `Chủ đề: ${card.topic}. Nhóm: ${card.group}`, '', images, ''];
    if (card.synonyms?.length) lines.push(`Đồng nghĩa: ${card.synonyms.join(', ')}`, '');
    if (card.antonyms?.length) lines.push(`Trái nghĩa: ${card.antonyms.join(', ')}`, '');
    card.senses.forEach((sense, index) => {
      lines.push(`${index + 1}. _${sense.pos}_: ${sense.definition}`);
      sense.examples.forEach((example) => lines.push(`   - ${example}`));
    });
    const groups = Object.entries(card.forms ?? {});
    if (groups.length) {
      lines.push('', '**Dạng biến đổi:**');
      groups.forEach(([pos, values]) => lines.push(`- ${FORM_GROUPS[pos]}: ${values.join(', ')}`));
      if (card.verbParts) lines.push(`- Quá khứ: ${card.verbParts.past}. Quá khứ phân từ: ${card.verbParts.participle}`);
    }
    if (card.related?.length) {
      lines.push('', '**Từ phái sinh:**');
      card.related.forEach((related) => lines.push(`- **${related.word}** (_${related.pos}_): ${related.definition} Ví dụ: ${related.example}`));
    }
    if (card.note) lines.push('', '**Note:**', ...card.note.split('\n').map((line) => `- ${line}`));
    if (card.seeAlso?.length) lines.push('', `**Xem thêm:** ${card.seeAlso.join(', ')}`);
    return lines.join('\n');
  });
  return [`# Duyệt Library: ${cards.length} thẻ`, ...sections].join('\n\n') + '\n';
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const cards = JSON.parse(readFileSync(new URL('../library/cards.json', import.meta.url), 'utf8'));
  const errors = validateLibrary(cards);
  if (errors.length) {
    console.error(errors.join('\n'));
    console.error(`\n${errors.length} lỗi.`);
    process.exit(1);
  }
  console.log(`Đạt: ${cards.length} thẻ, không có lỗi.`);
  const bare = cards.filter((card) => !card.images.length).length;
  if (bare) console.log(`${bare} thẻ chưa có ảnh.`);
  const flag = process.argv.indexOf('--review');
  if (flag >= 0) {
    // Không ghi từ nào thì duyệt tất cả; có ghi thì chỉ duyệt các thẻ đó.
    const wanted = process.argv.slice(flag + 1);
    const target = new URL('../library/REVIEW.md', import.meta.url);
    writeFileSync(target, renderReview(wanted.length ? cards.filter((card) => wanted.includes(card.word)) : cards, 'https://english-cards-54m.pages.dev/api/vocabulary-image?key='));
    console.log(`Đã tạo ${fileURLToPath(target)}`);
  }
}
