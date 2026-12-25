import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';
import { resolve } from 'node:path';

const report = JSON.parse(await readFile('.private/publication/editorial-packages.json', 'utf8'));
const schedule = JSON.parse(await readFile('content/scheduledPosts.json', 'utf8'));
const preview = resolve(report.directory, 'preview');
assert.ok(preview.startsWith(resolve('.private/editorial-packages') + '\\') || preview.startsWith(resolve('.private/editorial-packages') + '/'));
const base = 'http://127.0.0.1:4175';
const ready = async () => { try { return (await fetch(base, { signal: AbortSignal.timeout(1000) })).ok; } catch { return false; } };
assert.equal(await ready(), false, 'Port 4175 is already in use; do not test an unknown server.');
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--outDir', preview, '--host', '127.0.0.1', '--port', '4175', '--strictPort'], { windowsHide: true, stdio: 'ignore' });
let browser;
const checks = [];
const screenshots = '.private/browser/scheduled-blog';
try {
  for (let count = 0; count < 100 && !await ready(); count++) await new Promise(done => setTimeout(done, 100));
  assert.ok(await ready(), 'Preview did not start');
  await mkdir(screenshots, { recursive: true });
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
    const context = await browser.newContext({ viewport, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce' });
    // All test reads stay local; no Google collection, remote chat or AI calls.
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin === base || url.protocol === 'data:') return route.continue();
      if (url.origin === 'https://oraculoluzrey.com' && url.pathname.startsWith('/assets/')) return route.fulfill({ response: await context.request.get(base + url.pathname) });
      return route.abort();
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base + '/blog');
    await page.getByRole('heading', { name: 'Bitácora del Oráculo', exact: true }).waitFor();
    const reject = page.getByRole('button', { name: 'Rechazar medición', exact: true });
    if (await reject.count()) await reject.first().click();
    assert.equal(await page.locator('.blog-card').count(), 19 + schedule.length);
    const firstTitle = await page.locator('.blog-card h2').first().textContent();
    assert.equal(firstTitle, schedule.at(-1).title);
    await page.screenshot({ path: `${screenshots}/blog-${viewport.width}.png`, fullPage: false });
    for (const entry of schedule) {
      const response = await page.goto(base + '/blog/' + entry.slug);
      assert.equal(response.status(), 200);
      await page.getByRole('heading', { level: 1, name: entry.title, exact: true }).waitFor();
      assert.equal(await page.locator('h1').count(), 1);
      assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://oraculoluzrey.com/blog/' + entry.slug);
      assert.equal(await page.locator('.article-dates time').first().getAttribute('datetime'), entry.published_at);
      const body = await page.locator('.markdown-content').innerText();
      assert.ok(body.split(/\s+/).length > 500 && !body.includes('�'));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
      await page.locator('.article-header img').evaluate(image => image.decode());
      await page.screenshot({ path: `${screenshots}/${entry.slug}-${viewport.width}.png`, fullPage: true });
      const guide = page.locator('.markdown-content a[href^="/guide/"]').first();
      await guide.click();
      await page.locator('h1').waitFor();
      assert.ok(new URL(page.url()).pathname.startsWith('/guide/'));
      checks.push({ viewport: viewport.width, slug: entry.slug, passed: true });
    }
    assert.deepEqual(errors, []);
    await context.close();
  }
  await writeFile('.private/publication/scheduled-blog-ui.json', JSON.stringify({ checks, passed: true, isolated: true }, null, 2));
  console.log(JSON.stringify({ checks: checks.length, passed: true, screenshots }));
} finally {
  await browser?.close();
  server.kill();
}
