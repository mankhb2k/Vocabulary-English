// Tải ảnh lên thư mục của từ trên R2 và ghi vào library/cards.json.
// Dùng: node scripts/add_images.mjs <từ> <ảnh> ["câu mô tả"] [ảnh ["câu mô tả"]...]
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { extname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { MAX_IMAGES, slug } from './validate_library.mjs';

const BUCKET = 'english-vocabulary-image';
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = { '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png' };

// Tên file theo nội dung: cùng một ảnh cho cùng một khóa, ảnh khác không bao giờ đè lên.
export function imageKey(word, bytes, extension) {
  const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
  return `vocabulary/${slug(word)}/${hash}${extension === '.jpeg' ? '.jpg' : extension}`;
}

export function uploadImage(key, file) {
  const wrangler = fileURLToPath(new URL('../node_modules/wrangler/bin/wrangler.js', import.meta.url));
  execFileSync(process.execPath, [wrangler, 'r2', 'object', 'put', `${BUCKET}/${key}`, '--file', file, '--content-type', TYPES[extname(key)], '--remote'], { stdio: 'pipe' });
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [word, ...rest] = process.argv.slice(2);
  // Tham số không phải tên file ảnh là câu mô tả của ảnh đứng ngay trước nó.
  const files = [];
  const captions = new Map();
  rest.forEach((value) => {
    if (TYPES[extname(value).toLowerCase()]) files.push(value);
    else if (files.length) captions.set(files.at(-1), value);
    else fail(`${value}: chỉ nhận webp, jpg, png.`);
  });
  if (!word || !files.length) fail('Dùng: node scripts/add_images.mjs <từ> <ảnh> ["câu mô tả"] ...');
  const target = new URL('../library/cards.json', import.meta.url);
  const cards = JSON.parse(readFileSync(target, 'utf8'));
  const card = cards.find((item) => item.word.toLowerCase() === word.toLowerCase());
  if (!card) fail(`Không có thẻ "${word}" trong library/cards.json.`);

  // Kiểm tra hết trước khi tải lên, để không có ảnh nào lên R2 khi lệnh bị từ chối.
  const uploads = new Map();
  files.forEach((file) => {
    const extension = extname(file).toLowerCase();
    if (!TYPES[extension]) fail(`${file}: chỉ nhận webp, jpg, png.`);
    const bytes = readFileSync(file);
    if (bytes.length > MAX_BYTES) fail(`${file}: ảnh phải nhỏ hơn 5MB.`);
    const key = imageKey(card.word, bytes, extension);
    if (!card.images.includes(key)) uploads.set(key, file);
    if (captions.has(file)) card.captions = { ...card.captions, [key]: captions.get(file) };
  });
  if (card.images.length + uploads.size > MAX_IMAGES) fail(`"${card.word}" đang có ${card.images.length} ảnh, thêm ${uploads.size} thì vượt ${MAX_IMAGES}.`);

  // Ảnh đã có sẵn chỉ đổi câu mô tả.
  if (!uploads.size) writeFileSync(target, `${JSON.stringify(cards, null, 2)}\n`);
  uploads.forEach((file, key) => {
    uploadImage(key, file);
    card.images.push(key);
    writeFileSync(target, `${JSON.stringify(cards, null, 2)}\n`);
    console.log(`Đã tải lên ${key}`);
  });
  console.log(`"${card.word}" có ${card.images.length}/${MAX_IMAGES} ảnh. Chạy scripts/sync_library.mjs để đưa lên D1.`);
}
