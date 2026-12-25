import { test, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const consentKey = 'oracle_measurement_consent_v1';
const googlePattern = /https:\/\/[^/]*(googletagmanager\.com|google-analytics\.com|doubleclick\.net)\//;
const config = { measurementId: 'G-TEST000001', enhancedMeasurementDisabled: true };
const commands = page => page.evaluate(() => (window.dataLayer ?? []).map(item => Array.from(item)));
const eventNames = async page => (await commands(page)).filter(item => item[0] === 'event').map(item => item[1]);

test.beforeEach(async ({ context, page }) => {
  page.analyticsRequests = [];
  page.testErrors = [];
  page.on('pageerror', error => page.testErrors.push(error.message));
  await context.route('**/measurement.json', route => route.fulfill({ json: config }));
  // No real tag or analytics collection request is allowed during these tests.
  await context.route(googlePattern, route => { page.analyticsRequests.push(route.request().url()); return route.fulfill({ contentType: 'text/javascript', body: '/* isolated analytics test */' }); });
  await context.route('**/*.supabase.co/**', route => route.fulfill({ json: [] }));
});
test.afterEach(async ({ page }) => { expect(page.testErrors).toEqual([]); });

test('rejecting loads no Google tag, persists after reload and leaves the notebook usable', async ({ page }, info) => {
  await page.goto('/notebook?question=PRIVATE');
  const panel = page.getByRole('region', { name: 'Preferencias de medición' });
  await expect(panel).toBeVisible();
  expect(page.analyticsRequests).toHaveLength(0);
  expect(await commands(page)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await mkdir('.private/browser/screenshots', { recursive: true });
  await page.screenshot({ path: `.private/browser/screenshots/${info.project.name}-measurement.png` });
  await panel.getByRole('button', { name: 'Rechazar medición', exact: true }).click();
  await expect(panel).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Descargar mi cuaderno' }).click();
  expect((await download).suggestedFilename()).toBe('cuaderno-siete-pasos.pdf');
  await page.reload();
  await page.getByRole('button', { name: 'Preferencias de medición', exact: true }).click();
  await expect(panel).toBeVisible();
  await panel.getByRole('button', { name: 'Cerrar preferencias' }).click();
  expect(page.analyticsRequests).toHaveLength(0);
  expect(await commands(page)).toEqual([]);
});

test('acceptance loads once, records clean SPA pages once and measures the PDF click', async ({ page }) => {
  await page.goto('/notebook?email=PRIVATE#PRIVATE');
  await page.getByRole('button', { name: 'Aceptar medición', exact: true }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect.poll(() => page.analyticsRequests.length).toBe(1);
  expect(await eventNames(page)).toEqual(['page_view']);
  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Descargar mi cuaderno' }).click();
  await download;
  await page.getByRole('link', { name: 'Hacer el recorrido en la web' }).click();
  await expect.poll(async () => (await eventNames(page)).filter(name => name === 'page_view').length).toBe(2);
  await page.getByRole('textbox', { name: 'Mi cuaderno de este paso' }).fill('PRIVATE_EMAIL@example.com PRIVATE_NOTE');
  await page.getByRole('button', { name: 'Marcar como completado', exact: true }).click();
  await page.getByRole('button', { name: 'Siguiente paso', exact: true }).click();
  expect((await eventNames(page)).filter(name => name === 'page_view')).toHaveLength(2);
  expect(await eventNames(page)).toEqual(['page_view', 'notebook_download', 'page_view', 'journey_start', 'journey_step_complete']);
  const payload = await commands(page);
  expect(JSON.stringify(payload)).not.toContain('PRIVATE');
  const options = payload.find(item => item[0] === 'config')[2];
  expect(options.page_location).toBeUndefined();
  const completion = payload.find(item => item[0] === 'event' && item[1] === 'journey_step_complete');
  expect(completion[2].page_location).toBe('https://oraculoluzrey.com/journey');
  expect(options.send_page_view).toBe(false);
  expect(options.allow_google_signals).toBe(false);
  expect(payload[0]).toEqual(['consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }]);
  expect(page.analyticsRequests).toHaveLength(1);
});

test('withdrawing consent clears Analytics cookies, reloads and preserves journal data', async ({ page, context }) => {
  await page.goto('/journey');
  await page.getByRole('button', { name: 'Aceptar medición', exact: true }).click();
  await expect.poll(() => page.analyticsRequests.length).toBe(1);
  await page.getByRole('textbox', { name: 'Mi cuaderno de este paso' }).fill('MY_PRIVATE_NOTE');
  await context.addCookies([{ name: '_ga', value: 'test-cookie', url: 'http://127.0.0.1:4173/' }, { name: '_ga_TEST000001', value: 'test-session', url: 'http://127.0.0.1:4173/' }]);
  const before = await page.evaluate(() => localStorage.getItem('oracle_personal_v1'));
  await page.getByRole('button', { name: 'Preferencias de medición', exact: true }).click();
  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Rechazar medición', exact: true }).click()]);
  await expect(page.getByRole('textbox', { name: 'Mi cuaderno de este paso' })).toHaveValue('MY_PRIVATE_NOTE');
  expect(await page.evaluate(() => localStorage.getItem('oracle_personal_v1'))).toBe(before);
  expect((await context.cookies()).filter(cookie => cookie.name.startsWith('_ga'))).toEqual([]);
  expect(await commands(page)).toEqual([]);
  expect(page.analyticsRequests).toHaveLength(1);
});

test('unconfigured or unchecked properties do not show a consent banner or load Google', async ({ page, context }) => {
  for (const value of [{ measurementId: '', enhancedMeasurementDisabled: false }, { ...config, enhancedMeasurementDisabled: false }]) {
    await context.route('**/measurement.json', route => route.fulfill({ json: value }));
    await page.goto('/');
    await page.getByRole('button', { name: 'Preferencias de medición', exact: true }).click();
    await expect(page.getByText('La medición de Google Analytics no está activada en esta web.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Aceptar medición', exact: true })).toHaveCount(0);
  }
  expect(page.analyticsRequests).toHaveLength(0);
});

test('expired consent asks again and never replays earlier actions', async ({ page }) => {
  await page.addInitScript(key => localStorage.setItem(key, JSON.stringify({ version: 1, choice: 'accepted', time: Date.now() - 181 * 86400000 })), consentKey);
  await page.goto('/journey');
  await expect(page.getByRole('button', { name: 'Aceptar medición', exact: true })).toBeVisible();
  expect(page.analyticsRequests).toHaveLength(0);
  await page.getByRole('button', { name: 'Rechazar medición', exact: true }).click();
  await page.getByRole('button', { name: 'Marcar como completado', exact: true }).click();
  await page.getByRole('button', { name: 'Preferencias de medición', exact: true }).click();
  await page.getByRole('button', { name: 'Aceptar medición', exact: true }).click();
  expect(await eventNames(page)).toEqual(['page_view']);
});
