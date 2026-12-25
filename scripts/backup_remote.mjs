import 'dotenv/config';
import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, resolve, sep } from 'node:path';
import { createClient } from '@supabase/supabase-js';

const refreshContent = process.argv.includes('--refresh-content');
const destination = `.backups/${new Date().toISOString().replace(/[:.]/g, '-')}-remote`;
await mkdir('.backups', { recursive: true });
await mkdir(destination);
const client = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);
const report = { scope: 'Rows readable with the configured public key; not a full database dump or a bucket export.', tables: {}, assets: [] };
const exported = {};
for (const table of ['decks', 'cards', 'blog_posts', 'horoscopes', 'messages']) {
  const rows = [];
  let failure;
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await client.from(table).select('*').order(table === 'horoscopes' ? 'date' : 'id').range(offset, offset + 499);
    if (error) { failure = error.message; break; }
    rows.push(...data);
    if (data.length < 500) break;
  }
  const json = JSON.stringify(rows, null, 2);
  await writeFile(`${destination}/${table}.json`, json);
  exported[table] = rows;
  report.tables[table] = { rows: rows.length, error: failure ?? null, sha256: createHash('sha256').update(json).digest('hex') };
}
await mkdir(`${destination}/assets`, { recursive: true });
const urls = [...new Set([...exported.cards.map(c => c.image), ...exported.blog_posts.map(p => p.image_url)].filter(Boolean))];
let cursor = 0;
await Promise.all(Array.from({ length: 5 }, async () => {
  while (cursor < urls.length) {
    const url = urls[cursor++];
    const entry = { url };
    try {
      const parsed = new URL(url);
      const allowed = parsed.protocol === 'https:' && (parsed.hostname.endsWith('.supabase.co') || parsed.hostname === 'images.unsplash.com' || parsed.hostname === 'oraculoluzrey.com');
      if (!allowed) { entry.skipped = 'External host outside the image backup allowlist'; }
      else {
        const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const bytes = Buffer.from(await response.arrayBuffer());
        const isImage = (bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP') || bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])) || bytes.subarray(0, 4).equals(Buffer.from([137, 80, 78, 71]));
        if (!isImage) throw new Error('The URL did not return a supported image file');
        entry.file = `assets/${createHash('sha256').update(url).digest('hex')}`;
        entry.contentType = response.headers.get('content-type');
        entry.sha256 = createHash('sha256').update(bytes).digest('hex');
        entry.bytes = bytes.length;
        await writeFile(`${destination}/${entry.file}`, bytes);
        if (refreshContent && parsed.hostname === 'oraculoluzrey.com' && parsed.pathname.startsWith('/assets/')) {
          const root = resolve('public/assets');
          const asset = resolve('public', `.${decodeURIComponent(parsed.pathname)}`);
          if (!asset.startsWith(root + sep)) throw new Error('Asset path outside public/assets');
          await mkdir(dirname(asset), { recursive: true });
          await writeFile(asset, bytes);
        }
      }
    } catch (error) { entry.error = error.message; }
    report.assets.push(entry);
  }
}));
await writeFile(`${destination}/manifest.json`, JSON.stringify(report, null, 2));
if (refreshContent && !report.tables.cards.error && exported.cards.length && !report.tables.decks.error && !report.tables.blog_posts.error) {
  await writeFile('src/data/contentSnapshot.json', JSON.stringify({ decks: exported.decks, cards: exported.cards, posts: exported.blog_posts }, null, 2));
}
console.log(JSON.stringify({ destination, tables: report.tables, images: report.assets.length, saved: report.assets.filter(x => x.file && !x.error).length, failed: report.assets.filter(x => x.error || x.skipped).length }));
