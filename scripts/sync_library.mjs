// Tạo file SQL đưa library/cards.json lên D1. Script không tự ghi vào database.
// Dùng: node scripts/sync_library.mjs <file.sql>
// Script chỉ thêm và cập nhật thẻ. Muốn xóa thẻ thì phải xóa riêng, có chủ ý.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { validateLibrary } from './validate_library.mjs';

const capitalize = (value) => value.charAt(0).toUpperCase() + value.slice(1);
const quote = (value) => `'${String(value).replace(/'/g, "''")}'`;

// Các cột definition, example, usage_note giữ dạng chữ thường để web hiện tại đọc được.
export function toRow(card) {
  const related = card.related ?? [];
  const relatedLine = related.length ? `Related forms: ${related.map((item) => `${item.word} (${item.pos})`).join(', ')}.` : '';
  return {
    id: card.id,
    word: card.word,
    definition: card.senses.map((sense) => `${capitalize(sense.pos)}: ${sense.definition}`).join('\n'),
    pronunciation: card.pronunciation,
    meaning_vi: card.meaning ?? '',
    group_name: card.group ?? '',
    synonyms: JSON.stringify(card.synonyms ?? []),
    antonyms: JSON.stringify(card.antonyms ?? []),
    example: card.senses.flatMap((sense) => sense.examples).join('\n'),
    topic: card.topic,
    image_key: card.images[0] ?? '',
    images: JSON.stringify(card.images),
    captions: card.captions ? JSON.stringify(card.captions) : '',
    usage_note: [relatedLine, card.note].filter(Boolean).join(' '),
    senses: JSON.stringify(card.senses),
    forms: JSON.stringify(card.forms ?? {}),
    verb_parts: card.verbParts ? JSON.stringify(card.verbParts) : '',
    related: JSON.stringify(related),
    note: card.note ?? '',
    see_also: JSON.stringify(card.seeAlso ?? []),
  };
}

export function toSql(cards) {
  return cards.map((card) => {
    const row = toRow(card);
    const columns = Object.keys(row);
    const updates = columns.filter((column) => column !== 'id').map((column) => `${column} = excluded.${column}`);
    return `INSERT INTO vocabulary_entries (${columns.join(', ')})\nVALUES (${Object.values(row).map(quote).join(', ')})\nON CONFLICT(id) DO UPDATE SET ${updates.join(', ')};`;
  }).join('\n\n') + '\n';
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const target = process.argv[2];
  if (!target) {
    console.error('Thiếu đường dẫn file SQL. Dùng: node scripts/sync_library.mjs <file.sql>');
    process.exit(1);
  }
  const cards = JSON.parse(readFileSync(new URL('../library/cards.json', import.meta.url), 'utf8'));
  const errors = validateLibrary(cards);
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  writeFileSync(target, toSql(cards));
  console.log(`Đã tạo ${target} cho ${cards.length} thẻ.`);
}
