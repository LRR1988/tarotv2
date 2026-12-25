import { readFile, readdir, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { parse } from 'dotenv';
const routes = JSON.parse(await readFile('.private/build/routes.json', 'utf8'));
let checked = 0;
const files = [];
async function walk(directory) {
  for (const name of await readdir(directory)) {
    const path = `${directory}/${name}`;
    if ((await stat(path)).isDirectory()) await walk(path); else files.push(path);
  }
}
await walk('dist');
const redirectRules = await readFile('dist/.htaccess', 'utf8');
for (const file of files.filter(path => path.endsWith('.webp'))) {
  const bytes = await readFile(file);
  assert.ok(bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP', `Invalid WebP image: ${file}`);
}
const env = parse(await readFile('.env', 'utf8').catch(() => ''));
for (const file of files.filter(path => /\.(html|js|json)$/.test(path))) {
  const content = await readFile(file, 'utf8');
  if (env.OPENROUTER_API_KEY) assert.ok(!content.includes(env.OPENROUTER_API_KEY), `Private key present in ${file}`);
  assert.ok(!content.includes('sk-or-v1-'), `Private key pattern present in ${file}`);
}
for (const url of routes.indexable) {
  const path = decodeURIComponent(new URL(url).pathname);
  const html = await readFile(path === '/' ? 'dist/index.html' : `dist${path}/index.html`, 'utf8');
  assert.ok(html.includes(`<link rel="canonical" href="${url}"`), `Canonical mismatch: ${path}`);
  assert.equal((html.match(/<h1(?:\s|>)/g) ?? []).length, 1, `Expected a single page heading: ${path}`);
  assert.ok(!html.includes('noindex'), `Indexable page marked noindex: ${path}`);
  assert.ok(!html.includes('adsbygoogle.js'), `Advertising loaded before consent: ${path}`);
  assert.ok(html.includes('google-adsense-account'), `Missing ownership verification: ${path}`);
  assert.ok(!html.includes('hola@luzrey.com'), `Old contact address: ${path}`);
  for (const match of html.matchAll(/(?:src|href)="(\/assets\/[^"?#]+)(?:[?#][^"]*)?"/g)) {
    assert.ok(files.includes(`dist${match[1]}`), `Missing asset ${match[1]} in ${path}`);
  }
  for (const match of html.matchAll(/href="(\/[^" ]*)"/g)) {
    const destination = decodeURIComponent(new URL(match[1].replaceAll('&amp;', '&'), 'https://oraculoluzrey.com').pathname).replace(/\/$/, '') || '/';
    const target = destination === '/' ? 'dist/index.html' : `dist${destination}/index.html`;
    const hasRedirect = destination === '/spread' || redirectRules.includes(`RewriteRule ^${destination.slice(1)}/?$ `);
    assert.ok(files.includes(target) || files.includes(`dist${destination}`) || hasRedirect, `Broken internal link ${destination} in ${path}`);
  }
  const schema = html.match(/<script type="application\/ld\+json" id="page-schema">(.*?)<\/script>/s);
  assert.equal(JSON.parse(schema[1]).url, url);
  checked++;
}
assert.ok((await readFile('dist/404.html', 'utf8')).includes('noindex'));
const notebook = await readFile('dist/downloads/cuaderno-siete-pasos.pdf');
assert.equal(notebook.subarray(0, 5).toString(), '%PDF-');
assert.ok(notebook.length < 6_000_000, 'Keep the free notebook download below 6 MB');
assert.ok(notebook.equals(await readFile('public/downloads/cuaderno-siete-pasos.pdf')), 'Build must include the current notebook');
for (const route of ['/journey', '/notebook']) assert.ok(routes.indexable.includes(`https://oraculoluzrey.com${route}`), `Missing new public route: ${route}`);
const posts = JSON.parse(await readFile('src/data/blogSnapshot.json', 'utf8')).posts;
for (const post of posts) {
  const html = await readFile(`dist/blog/${post.slug}/index.html`, 'utf8');
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json" id="page-schema">(.*?)<\/script>/s)[1]);
  assert.equal(schema.dateModified, post.reviewed_at, `Article review date missing: ${post.slug}`);
}
assert.equal((await readFile('dist/ads.txt', 'utf8')).trim(), 'google.com, pub-3842841602502033, DIRECT, f08c47fec0942fa0');
assert.ok(!(await readdir('dist')).some(name => name === '.env' || name === '.private' || name === '.backups'));
assert.equal((await readFile('dist/googlebd6b0c02d613da0b.html', 'utf8')).trim(), 'google-site-verification: googlebd6b0c02d613da0b.html');
const measurement = JSON.parse(await readFile('dist/measurement.json', 'utf8'));
assert.ok(measurement.measurementId === '' || /^G-[A-Z0-9]{6,20}$/.test(measurement.measurementId), 'Invalid Analytics property');
assert.equal(typeof measurement.enhancedMeasurementDisabled, 'boolean');
const aliases = JSON.parse(await readFile('src/data/cardAliases.json', 'utf8'));
const cards = JSON.parse(await readFile('src/data/deckSnapshot.json', 'utf8')).cards;
const api = JSON.parse(await readFile('dist/api/cards.json', 'utf8'));
assert.equal(api.length, cards.length);
for (const card of cards) assert.equal(api.find(item => item.id === card.id)?.interpretation_present, card.interpretation_present, `API has stale copy: ${card.id}`);
const redirects = await readFile('dist/.htaccess', 'utf8');
for (const [oldId, newId] of Object.entries(aliases)) {
  assert.ok(redirects.includes(`RewriteRule ^archive/${oldId}/?$ /archive/${newId} [R=301,L]`));
  assert.ok(!api.some(card => card.id === oldId));
  assert.ok(!routes.indexable.some(url => new URL(url).pathname === `/archive/${oldId}`));
}
console.log(`Verified ${checked} indexable HTML pages, local assets, metadata, 404, AdSense ownership and absence of private keys in ${resolve('dist')}.`);
