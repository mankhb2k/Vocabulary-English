// Tạo ảnh cho thẻ từ library/word-images/prompts.json vào library/word-images/<từ>-<số>.webp.
// Chỉ tạo ảnh ở máy: chưa tải lên R2, chưa đổi cards.json. Ảnh đã có thì bỏ qua, nên chạy lại được.
// Dùng: node scripts/generate_images.mjs --check          kiểm tra danh sách, không gọi API
//       node scripts/generate_images.mjs "wait" "cook"     chỉ tạo các từ này
//       node scripts/generate_images.mjs                   tạo hết phần còn thiếu
// Ảnh thứ hai của một từ: thêm một dòng nữa cho từ đó trong prompts.json.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { slug, validateLibrary } from './validate_library.mjs';

const folder = new URL('../library/word-images/', import.meta.url);
const plan = JSON.parse(readFileSync(new URL('prompts.json', folder), 'utf8'));
const cards = JSON.parse(readFileSync(new URL('../library/cards.json', import.meta.url), 'utf8'));
const args = process.argv.slice(2);

const counts = new Map();
const jobs = plan.images.map(([word, caption, scene]) => {
  counts.set(word, (counts.get(word) || 0) + 1);
  const full = scene.replace(/\{(\w+)\}/g, (match, name) => plan.characters[name] || match);
  return { word, caption, prompt: `${full} ${plan.style}`, file: `${slug(word)}-${counts.get(word)}.webp` };
});

// Câu mô tả được kiểm tra bằng đúng bộ kiểm tra của thư viện, trước khi tốn tiền tạo ảnh.
function problems() {
  const copy = structuredClone(cards);
  const found = [];
  jobs.forEach((job, index) => {
    const card = copy.find((item) => item.word === job.word);
    if (!card) return found.push(`Không có thẻ "${job.word}".`);
    if (/\{\w+\}/.test(job.prompt)) found.push(`${job.word}: tên nhân vật không có trong danh sách.`);
    const key = `vocabulary/${slug(job.word)}/${index.toString(16).padStart(12, '0')}.webp`;
    card.images = [...card.images, key];
    card.captions = { ...card.captions, [key]: job.caption };
    return null;
  });
  return [...found, ...validateLibrary(copy).map((error) => (typeof error === 'string' ? error : JSON.stringify(error)))];
}

const errors = problems();
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
if (args.includes('--check')) {
  console.log(`Đạt: ${jobs.length} ảnh, ${counts.size} từ.`);
  process.exit(0);
}

const env = readFileSync(new URL('../.env', import.meta.url), 'utf8');
const key = env.match(/^OPENAIKEY=\s*["']?([^"'\r\n]+)/m)?.[1]?.trim();
if (!key) throw new Error('OPENAIKEY is missing from .env');

const queue = jobs.filter((job) => (!args.length || args.includes(job.word)) && !existsSync(new URL(job.file, folder)));
const log = fileURLToPath(new URL('cost.log', folder));
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let spent = 0;
let made = 0;
let stopped = '';

async function make(job) {
  for (let attempt = 1; attempt <= 6 && !stopped; attempt += 1) {
    const response = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ model: 'gpt-image-2.6-flare', prompt: job.prompt, size: '1200x800', quality: 'low', output_format: 'webp', output_compression: 88, n: 1 }),
      signal: AbortSignal.timeout(420000),
    }).catch((error) => ({ ok: false, status: 0, json: async () => ({ error: { message: error.message } }) }));
    const body = await response.json().catch(() => ({}));
    if (response.ok) {
      writeFileSync(new URL(job.file, folder), Buffer.from(body.data[0].b64_json, 'base64'));
      const usage = body.usage || {};
      const cost = ((usage.input_tokens || 0) * 5 + (usage.output_tokens || 0) * 30) / 1e6;
      spent += cost;
      made += 1;
      appendFileSync(log, `${job.file}\t${cost.toFixed(5)}\n`);
      console.log(`OK ${job.file} (${made}/${queue.length})`);
      return;
    }
    const reason = `HTTP ${response.status} ${body.error?.code || ''} ${body.error?.message || ''}`;
    // Hết tiền hoặc sai khóa thì dừng cả lượt thay vì thử tiếp từng ảnh.
    if (response.status === 401 || response.status === 403 || /insufficient_quota|billing/.test(reason)) stopped = reason;
    if (stopped || (response.status >= 400 && response.status < 500 && response.status !== 429)) {
      console.log(`FAIL ${job.file}: ${reason}`);
      return;
    }
    console.log(`Thử lại ${job.file} (lần ${attempt}): ${reason}`);
    await sleep(Math.min(60000, 5000 * 2 ** (attempt - 1)));
  }
}

const pending = [...queue];
await Promise.all(Array.from({ length: 5 }, async () => { while (pending.length && !stopped) await make(pending.shift()); }));
const missing = jobs.filter((job) => !existsSync(new URL(job.file, folder))).map((job) => job.word);
console.log(`Tạo ${made}/${queue.length} ảnh, lượt này khoảng $${spent.toFixed(2)}. Còn thiếu ${missing.length}: ${missing.join(', ')}`);
if (stopped) console.log(`Đã dừng: ${stopped}`);
