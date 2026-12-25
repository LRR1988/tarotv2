// Inspect the real Google tag's generated requests in an isolated local browser.
// Collection endpoints are intercepted: this check never sends test events to GA.
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const baseURL = 'http://127.0.0.1:4173';
const config = await (await fetch(`${baseURL}/measurement.json`, { cache: 'no-store' })).json();
assert.equal(config.enhancedMeasurementDisabled, true);
assert.match(config.measurementId, /^G-/);
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const context = await browser.newContext({ locale: 'es-ES' });
  const page = await context.newPage();
  const requests = [];
  const payloads = [];
  const errors = [];
  const failedRequests = [];
  page.on('requestfailed', request => failedRequests.push({ url: request.url().split('?')[0], error: request.failure()?.errorText }));
  page.on('pageerror', error => errors.push(error.message));
  await page.route(/https:\/\/[^/]*(google-analytics\.com|analytics\.google\.com|doubleclick\.net)\//, route => {
    const request = route.request();
    payloads.push({ url: request.url(), body: request.postData() ?? '' });
    return route.fulfill({ status: 204 });
  });
  await page.route(/https:\/\/[^/]*googletagmanager\.com\//, route => {
    const request = route.request();
    requests.push(request.url());
    if (new URL(request.url()).pathname === '/gtag/js') return route.continue();
    payloads.push({ url: request.url(), body: request.postData() ?? '' });
    return route.fulfill({ status: 204 });
  });
  await page.route('**/*.supabase.co/**', route => route.fulfill({ json: [] }));
  await page.goto(`${baseURL}/notebook?email=PRIVATE_TEST_MARKER#PRIVATE_TEST_MARKER`);
  await page.getByRole('button', { name: 'Aceptar medición', exact: true }).waitFor();
  assert.equal(requests.length, 0);
  assert.equal(payloads.length, 0);
  await page.getByRole('button', { name: 'Aceptar medición', exact: true }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Descargar mi cuaderno' }).click();
  await download;
  await page.getByRole('link', { name: 'Hacer el recorrido en la web' }).click();
  await page.getByRole('textbox', { name: 'Mi cuaderno de este paso' }).fill('PRIVATE_TEST_MARKER');
  await page.getByRole('button', { name: 'Marcar como completado', exact: true }).click();
  for (let attempt = 0; attempt < 40; attempt++) {
    if (payloads.some(payload => `${payload.url}&${payload.body}`.includes('journey_step_complete'))) break;
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  assert.equal(requests.filter(url => url.includes('/gtag/js')).length, 1);
  assert.ok(payloads.length, `Real Google tag did not generate collection requests: ${JSON.stringify(failedRequests)}`);
  const all = JSON.stringify(payloads);
  assert.ok(!all.includes('PRIVATE_TEST_MARKER'), 'Private text appeared in a generated request');
  const events = payloads.flatMap(({ url, body }) => (body ? body.split('\n') : ['']).map(line => {
    const params = new URLSearchParams(new URL(url).search);
    for (const [key, value] of new URLSearchParams(line)) params.set(key, value);
    return params;
  })).filter(params => params.has('en'));
  assert.equal(events.filter(params => params.get('en') === 'page_view').length, 2, 'Unexpected automatic or duplicate pageviews');
  assert.ok(events.some(params => params.get('en') === 'notebook_download'));
  assert.ok(events.some(params => params.get('en') === 'journey_step_complete'));
  assert.deepEqual(events.filter(params => params.get('en') === 'page_view').map(params => params.get('dl')), ['https://oraculoluzrey.com/notebook', 'https://oraculoluzrey.com/journey']);
  assert.ok(events.filter(params => params.get('en').startsWith('journey_')).every(params => params.get('dl') === 'https://oraculoluzrey.com/journey'));
  assert.ok(events.every(params => params.get('tid') === config.measurementId));
  assert.ok(!events.some(params => ['form_start', 'form_submit', 'view_search_results'].includes(params.get('en'))));
  assert.deepEqual(errors, []);
  const report = { property: config.measurementId, tag_requests: requests.length, collector_requests_intercepted: payloads.length, private_text_absent: true, events: events.map(params => ({ name: params.get('en'), page: params.get('dl') })), note: 'Collection intercepted locally; receipt in the Analytics account is a separate check.' };
  await mkdir('.private/publication', { recursive: true });
  await writeFile('.private/publication/analytics-real-tag-check.json', JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
} finally { await browser.close(); }
