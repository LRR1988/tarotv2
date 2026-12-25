import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

await mkdir('.private/tests', { recursive: true });
await build({ entryPoints: ['src/lib/measurement.ts'], outfile: '.private/tests/measurement.js', bundle: true, platform: 'node', format: 'esm' });
const { parseConsent, measurementPage, measurementParams, measurementReferrer } = await import(pathToFileURL(resolve('.private/tests/measurement.js')));

test('consent requires an explicit valid choice, known version and unexpired timestamp', () => {
  const now = Date.now();
  for (const choice of ['accepted', 'rejected']) assert.equal(parseConsent(JSON.stringify({ version: 1, choice, time: now }), now), choice);
  for (const value of [null, '{', '{}', JSON.stringify({ version: 2, choice: 'accepted', time: now }), JSON.stringify({ version: 1, choice: 'accepted', time: now + 1 }), JSON.stringify({ version: 1, choice: 'accepted', time: now - 180 * 86400000 })]) assert.equal(parseConsent(value, now), 'unknown');
});

test('only known page paths and editorial titles can reach analytics', () => {
  const clean = measurementPage('/journey');
  assert.deepEqual(measurementPage('/journey?note=PRIVATE#PRIVATE'), clean);
  assert.equal(measurementPage('/unknown/PRIVATE').path, '/404');
  assert.equal(measurementPage('/%E0%A4%A').path, '/404');
  assert.equal(measurementPage('/constructor').path, '/404');
  assert.equal(measurementPage('/spread').path, '/spread/knowledge');
  assert.equal(measurementPage('/archive/nature-micelio/').path, '/archive/nature-micelio');
  assert.equal(JSON.stringify(measurementPage('/private@example.com?PRIVATE')).includes('PRIVATE'), false);
});

test('event payloads discard user text and every field outside the strict allowlist', () => {
  assert.deepEqual(measurementParams('journey_step_complete', { step: 3, note: 'PRIVATE', email: 'PRIVATE', question: 'PRIVATE', card_id: 'PRIVATE' }), { step: 3 });
  for (const step of [0, 8, '3', NaN, Infinity, {}]) assert.deepEqual(measurementParams('journey_step_complete', { step }), {});
  assert.deepEqual(measurementParams('card_share', { format: 'story', note: 'PRIVATE' }), { format: 'story' });
  assert.deepEqual(measurementParams('card_download', { format: 'PRIVATE' }), {});
  assert.deepEqual(measurementParams('donation_click', { value: 100, currency: 'EUR' }), {});
  assert.equal(measurementParams('PRIVATE', {}), null);
});

test('referrers keep only the external origin, never the path, credentials or search text', () => {
  assert.equal(measurementReferrer('https://google.es/search?q=PRIVATE#PRIVATE'), 'https://google.es/');
  assert.equal(measurementReferrer('https://USER:SECRET@example.org/PRIVATE'), 'https://example.org/');
  for (const url of ['', 'PRIVATE', 'javascript:PRIVATE', 'https://oraculoluzrey.com/history?PRIVATE', 'http://localhost:4173/PRIVATE']) assert.equal(measurementReferrer(url), '');
});
