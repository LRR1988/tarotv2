import { chromium, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const baseline = process.argv.includes('--baseline');
const origin = process.env.QA_ORIGIN || 'http://127.0.0.1:4173';
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origin).hostname), 'Use an isolated local preview');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const results = [];
try {
  for (const viewport of [{ width: 1365, height: 950 }, { width: 390, height: 844 }]) {
    const context = await browser.newContext({ viewport, locale: 'es-ES' });
    await context.route(/https:\/\/[^/]*(google-analytics\.com|analytics\.google\.com|doubleclick\.net|googletagmanager\.com)\//, r => r.fulfill({ status: 204 }));
    await context.route('**/*.supabase.co/**', r => r.fulfill({ json: [] }));
    await context.route('**/api/interpret.php', r => r.fulfill({ status: 503, json: { error: 'interpretation_unavailable' } }));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`${origin}/`);
    await page.getByRole('button', { name: 'Rechazar medición', exact: true }).click();
    await page.waitForTimeout(350);
    const afterConsent = await page.evaluate(() => ({ y: scrollY, focused: document.activeElement?.tagName }));
    results.push({ viewport, afterConsent });
    if (!baseline) assert.equal(afterConsent.y, 0, 'Choosing consent must not focus the footer and scroll away from the page');
    await page.goto(`${origin}/oracle`);
    await page.locator('.deck-card').first().click();
    await expect(page.locator('.chat-input').first()).toBeVisible();
    // Allow the drawing animation and the browser's focus scrolling to finish.
    await page.waitForTimeout(1200);
    const state = await page.evaluate(() => ({
      y: window.scrollY, height: document.documentElement.scrollHeight,
      viewport: innerHeight, focused: document.activeElement?.getAttribute('placeholder'),
    }));
    results.push({ viewport, afterDraw: state, errors });
    if (!baseline) {
      assert.equal(state.focused, null, 'Mounting chat must not steal focus or scroll the document');
      assert.ok(state.y < 400, `Reading unexpectedly scrolled to ${state.y}`);
      assert.deepEqual(errors, []);
    }
    await mkdir('.private/browser/editorial-20261116', { recursive: true });
    await page.screenshot({ path: `.private/browser/editorial-20261116/${baseline ? 'before' : 'after'}-draw-${viewport.width}.png`, fullPage: true });
    if (!baseline) {
      for (const slug of ['', '/preguntas-utiles', '/lectura-comentada', '/comparar-cartas', '/diario-de-cartas']) {
        await page.goto(`${origin}/guide${slug}`);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        assert.ok(await page.locator('.learning-guide').innerText().then(t => t.length > 2500));
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `Horizontal overflow: ${slug}`);
        await page.screenshot({ path: `.private/browser/editorial-20261116/guide${slug.replaceAll('/', '-') || '-index'}-${viewport.width}.png` });
      }
      await page.goto(`${origin}/guide/preguntas-utiles`);
      const sent = [];
      page.on('request', request => sent.push(request.url() + (request.postData() || '')));
      await page.getByLabel('La situación, sin datos personales').fill('QA_PRIVATE_NOTE');
      await page.getByLabel('Qué quieres trabajar').selectOption({ label: 'probar a pequeña escala' });
      await expect(page.locator('.question-workshop .reflection-box')).toContainText('QA_PRIVATE_NOTE');
      assert.ok(sent.every(value => !value.includes('QA_PRIVATE_NOTE')), 'Workshop text must remain local');
      await page.screenshot({ path: `.private/browser/editorial-20261116/workshop-${viewport.width}.png` });
      await page.locator('.question-workshop').getByRole('link', { name: 'Ir a las tiradas' }).click();
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
      await page.goto(`${origin}/horoscope`);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Signos para reflexionar');
      const signs = ['Aries', 'Tauro', 'Géminis', 'Cáncer', 'Leo', 'Virgo', 'Libra', 'Escorpio', 'Sagitario', 'Capricornio', 'Acuario', 'Piscis'];
      for (const sign of signs) {
        await page.getByRole('heading', { name: sign, exact: true }).click();
        await expect(page.getByText('Lectura simbólica sin fecha · Edición del 16/11/2026')).toBeVisible();
        await expect(page.getByRole('button', { name: 'Ampliar con Tarot', exact: true })).toHaveCount(4);
        assert.ok(!(await page.locator('body').innerText()).includes('Invalid Date'));
        await page.getByRole('button', { name: '← Volver a los signos' }).click();
      }
      await page.getByRole('heading', { name: 'Aries', exact: true }).click();
      await page.getByRole('button', { name: 'Ampliar con Tarot', exact: true }).first().click();
      await expect(page.getByRole('dialog', { name: 'Consejo del tarot' })).toBeVisible();
      await expect(page.getByRole('status')).toContainText('La interpretación adicional no está disponible', { timeout: 15000 });
      const card = await page.locator('.card-reveal-view h2').first().innerText();
      await page.getByRole('button', { name: 'Cerrar consejo', exact: true }).click();
      await page.reload();
      await page.getByRole('heading', { name: 'Aries', exact: true }).click();
      await page.getByRole('button', { name: 'Ver Consejo de Hoy', exact: true }).click();
      await expect(page.locator('.card-reveal-view h2').first()).toHaveText(card);
      await page.getByRole('button', { name: 'Cerrar consejo', exact: true }).click();
      await page.screenshot({ path: `.private/browser/editorial-20261116/sign-reading-${viewport.width}.png`, fullPage: true });
      results.push({ viewport, guides: 5, localWorkshop: true, signs: 12, savedExpansion: true, errors });
      assert.deepEqual(errors, []);
    }
    await context.close();
  }
} finally {
  await browser.close();
  await mkdir('.private/publication', { recursive: true });
  await writeFile(`.private/publication/editorial-${baseline ? 'baseline' : 'ui'}-20261116.json`, JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results, null, 2));
}
