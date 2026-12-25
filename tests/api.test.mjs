import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdir, copyFile, writeFile, readFile, mkdtemp } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createServer } from 'node:net';
import { phpArgs, phpBinary } from '../scripts/php-runtime.mjs';

test('PHP endpoint rejects invalid input, handles missing service, and enforces its ceiling without calling AI', async t => {
  const available = spawnSync(phpBinary, [...phpArgs, '-r', 'exit(function_exists("curl_init") ? 0 : 1);'], { windowsHide: true });
  if (available.error || available.status !== 0) { t.skip('PHP 8.1+ with cURL is not available'); return; }
  await mkdir('.private/tests', { recursive: true });
  const directory = await mkdtemp(resolve('.private/tests/api-'));
  await mkdir(`${directory}/public/api`, { recursive: true });
  await mkdir(`${directory}/.private`);
  for (const name of ['interpret.php', 'cards.json']) await copyFile(`public/api/${name}`, `${directory}/public/api/${name}`);
  const port = await new Promise(done => { const server = createServer(); server.listen(0, '127.0.0.1', () => { const port = server.address().port; server.close(() => done(port)); }); });
  const server = spawn(phpBinary, [...phpArgs, '-S', `127.0.0.1:${port}`, '-t', `${directory}/public`], { windowsHide: true, stdio: 'ignore', env: { ...process.env, OPENROUTER_API_KEY: '' } });
  const endpoint = `http://127.0.0.1:${port}/api/interpret.php`;
  t.after(() => server.kill());
  for (let attempt = 0; attempt < 50; attempt++) {
    try { await fetch(endpoint); break; } catch { await new Promise(done => setTimeout(done, 100)); }
  }
  const cards = JSON.parse(await readFile('public/api/cards.json', 'utf8'));
  const valid = { kind: 'spread', language: 'es', spread: 'formula', cardIds: [cards[0].id], question: 'Una reflexión sobre mi día' };
  async function post(body, status, error, origin = 'https://oraculoluzrey.com', contentType = 'application/json') {
    const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': contentType, Origin: origin }, body: typeof body === 'string' ? body : JSON.stringify(body) });
    assert.equal(response.status, status);
    assert.deepEqual(await response.json(), { error });
  }
  assert.equal((await fetch(endpoint)).status, 405);
  await post(valid, 415, 'json_required', undefined, 'text/plain');
  await post('{broken', 400, 'invalid_request');
  await post('x'.repeat(8193), 413, 'request_too_large');
  await post({ ...valid, cardIds: ['missing'] }, 400, 'unknown_card');
  await post({ ...valid, cardIds: [cards[0].id, cards[0].id] }, 400, 'duplicate_cards');
  await post({ ...valid, spread: 'celta' }, 400, 'invalid_spread');
  await post({ ...valid, question: ' ' }, 400, 'invalid_spread');
  await post({ ...valid, question: 'x'.repeat(2001) }, 400, 'invalid_question');
  await post({ ...valid, kind: 'expansion', sign: 'invented', area: 'Amor' }, 400, 'invalid_expansion');
  await post(valid, 503, 'interpretation_unavailable');
  // Misconfiguration must not send a paid model request or consume local quota.
  for (const model of ['openrouter/auto', 'vendor/paid-model', '', ['openrouter/free']]) {
    const encoded = Buffer.from(JSON.stringify(model)).toString('base64');
    await writeFile(`${directory}/.private/oracle-config.php`, `<?php return ['openrouter_key' => 'test-only', 'model' => json_decode(base64_decode('${encoded}'), true)];`);
    await post(valid, 503, 'interpretation_unavailable');
  }
  for (const fallbacks of [['vendor/paid-model'], 'openrouter/free', [null], ['openrouter/free', 'openrouter/free', 'openrouter/free']]) {
    const encoded = Buffer.from(JSON.stringify(fallbacks)).toString('base64');
    await writeFile(`${directory}/.private/oracle-config.php`, `<?php return ['openrouter_key' => 'test-only', 'fallback_models' => json_decode(base64_decode('${encoded}'), true)];`);
    await post(valid, 503, 'interpretation_unavailable');
  }
  // A zero ceiling permits exercising every validation path without an upstream call.
  await writeFile(`${directory}/.private/oracle-config.php`, "<?php return ['openrouter_key' => 'test-only', 'daily_limit' => 0];");
  await post(valid, 403, 'origin_not_allowed', 'https://untrusted.example');
  await post(valid, 429, 'daily_limit');
  await post({ ...valid, kind: 'expansion', sign: 'Aries', area: 'Amor' }, 429, 'daily_limit');
  await writeFile(`${directory}/.private/oracle-config.php`, "<?php return ['openrouter_key' => 'test-only', 'model' => 'vendor/free-model:free', 'fallback_models' => ['vendor/another:free', 'openrouter/free'], 'daily_limit' => 0];");
  await post(valid, 429, 'daily_limit');
});
