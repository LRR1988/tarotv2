// Isolated local UI; one synthetic interpretation goes through the live PHP API.
// No API key is loaded here and no Analytics collection is allowed.
import { chromium, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const baseURL = 'http://127.0.0.1:4173';
assert.ok((await fetch(`${baseURL}/spread/consult`)).ok, 'Start the local production preview first');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const report = { realRequests: 0, desktop: false, restoredOnMobile: false, errors: [] };
let interpretation;
let cards;
try {
  const context = await browser.newContext({ locale: 'es-ES', viewport: { width: 1365, height: 950 } });
  async function routes(target, realCall) {
    await target.route(/https:\/\/[^/]*(google-analytics\.com|analytics\.google\.com|doubleclick\.net|googletagmanager\.com)\//, route => route.fulfill({ status: 204 }));
    await target.route('**/*.supabase.co/**', route => route.fulfill({ json: [] }));
    await target.route('**/api/interpret.php', async route => {
      assert.ok(realCall, 'Restoring a saved reading must not make another AI request');
      report.realRequests++;
      assert.equal(report.realRequests, 1, 'Only one synthetic call is permitted');
      const payload = route.request().postDataJSON();
      assert.equal(payload.question, 'Consulta ficticia de prueba: ¿cómo puedo organizar mi día con más calma?');
      assert.equal(payload.kind, 'spread');
      assert.equal(payload.cardIds.length, 1);
      cards = payload.cardIds;
      const response = await route.fetch({ url: 'https://oraculoluzrey.com/api/interpret.php',
        headers: { 'Content-Type': 'application/json', Origin: 'https://oraculoluzrey.com' }, timeout: 23000 });
      const body = await response.json();
      report.apiStatus = response.status();
      interpretation = body.text;
      report.syntheticReading = interpretation;
      assert.equal(response.status(), 200);
      assert.ok(typeof interpretation === 'string' && interpretation.length > 30);
      assert.ok(!JSON.stringify(body).includes('sk-or-v1-'));
      await route.fulfill({ response });
    });
  }
  await routes(context, true);
  const page = await context.newPage();
  page.on('pageerror', error => report.errors.push(error.message));
  await page.goto(`${baseURL}/spread/consult`);
  await page.getByRole('button', { name: /Fórmula Maestra/ }).click();
  await page.getByRole('textbox').fill('Consulta ficticia de prueba: ¿cómo puedo organizar mi día con más calma?');
  await page.getByRole('button', { name: 'Convocar Arcano', exact: true }).click();
  await expect.poll(() => interpretation, { timeout: 30000 }).toBeTruthy();
  // The reading component displays plain text, preserving the provider's text.
  const firstSentence = interpretation.split('\n').find(line => line.trim().length > 20);
  assert.ok(firstSentence);
  await expect(page.locator('body')).toContainText(firstSentence, { timeout: 5000 });
  report.desktop = true;
  await mkdir('.private/browser', { recursive: true });
  await page.screenshot({ path: '.private/browser/oracle-real-desktop.png', fullPage: true });
  const state = await context.storageState();
  const mobile = await browser.newContext({ locale: 'es-ES', viewport: { width: 390, height: 844 }, storageState: state });
  await routes(mobile, false);
  const mobilePage = await mobile.newPage();
  mobilePage.on('pageerror', error => report.errors.push(error.message));
  await mobilePage.goto(`${baseURL}/spread/consult`);
  await expect(mobilePage.locator('body')).toContainText(firstSentence);
  const saved = await mobilePage.evaluate(() => JSON.parse(localStorage.getItem('master_spread_data')));
  assert.deepEqual(saved.cards.map(card => card.id), cards);
  assert.equal(saved.interpretation, interpretation);
  await mobilePage.reload();
  await expect(mobilePage.locator('body')).toContainText(firstSentence);
  await mobilePage.screenshot({ path: '.private/browser/oracle-real-mobile.png', fullPage: true });
  report.restoredOnMobile = true;
  assert.deepEqual(report.errors, []);
  report.syntheticReading = interpretation;
} finally {
  await browser.close();
  await mkdir('.private/publication', { recursive: true });
  await writeFile('.private/publication/openrouter-browser-check.json', JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}
