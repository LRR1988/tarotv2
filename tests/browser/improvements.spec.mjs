import { test, expect } from '@playwright/test';
import { mkdir, readFile } from 'node:fs/promises';

const content = { ...JSON.parse(await readFile('src/data/deckSnapshot.json', 'utf8')), ...JSON.parse(await readFile('src/data/blogSnapshot.json', 'utf8')) };
const shots = '.private/browser/screenshots';

test.beforeEach(async ({ page }) => {
  page.testErrors = [];
  page.on('pageerror', error => page.testErrors.push(error.message));
  await page.route('**/*.supabase.co/**', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/api/interpret.php', route => route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"interpretation_unavailable"}' }));
  await mkdir(shots, { recursive: true });
});
test.afterEach(async ({ page }) => { expect(page.testErrors).toEqual([]); });

async function noOverflow(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
}

test('journal notes persist, synchronize, download and link to the original card', async ({ page, context, isMobile }, info) => {
  await page.goto('/daily-card');
  await page.getByRole('button', { name: 'Descubrir mi carta', exact: true }).click();
  await page.getByRole('link', { name: 'Escribir en mi diario' }).click();
  const note = 'Una reflexión privada con acentos: mañana daré un pequeño paso.';
  const input = page.getByRole('textbox', { name: 'Lo que me llevo de esta carta' });
  await expect(input).toBeVisible();
  const second = await context.newPage();
  await second.goto('/history');
  await expect(second.getByRole('textbox')).toBeVisible();
  await page.bringToFront();
  await input.fill(note);
  await expect(page.getByText('Guardado en este navegador.', { exact: true })).toBeVisible();
  await expect(second.getByRole('textbox')).toHaveValue(note);
  await second.close();
  await page.reload();
  await expect(input).toHaveValue(note);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,follow');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar diario' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^diario-oraculo-.*\.txt$/);
  expect(await readFile(await download.path(), 'utf8')).toContain(note);
  await noOverflow(page);
  await page.screenshot({ path: `${shots}/${info.project.name}-journal-notes.png`, fullPage: true });
  const title = await page.locator('.journal-entry h2').innerText();
  await page.locator('.journal-entry h2 a').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  if (isMobile) await page.getByRole('button', { name: 'Abrir menú' }).click();
  await page.locator('#main-navigation').getByRole('link', { name: 'Mi diario', exact: true }).click();
  await expect(input).toHaveValue(note);
  await page.getByRole('searchbox').fill('zzzzzz');
  await expect(page.getByText('No hay cartas con ese nombre en tu diario.')).toBeVisible();
  await page.getByRole('searchbox').fill('');
  await expect(input).toHaveValue(note);
});

test('empty journal offers a first reading and explains session-only note storage', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Blocked', 'SecurityError'); } }); });
  await page.goto('/history');
  await expect(page.getByRole('button', { name: 'Descargar diario' })).toBeDisabled();
  await page.getByRole('link', { name: 'Descubrir mi carta de hoy' }).click();
  await page.getByRole('button', { name: 'Descubrir mi carta', exact: true }).click();
  await page.getByRole('link', { name: 'Escribir en mi diario' }).click();
  await page.getByRole('textbox').fill('Una nota temporal');
  await expect(page.getByText('Solo en esta sesión. Descarga el diario para conservarlo.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Descargar diario' })).toBeEnabled();
});

test('article search ignores accents, filters by topic and survives the return from an article', async ({ page }, info) => {
  await page.goto('/blog');
  await expect(page.locator('.blog-card')).toHaveCount(content.posts.length);
  await page.screenshot({ path: `${shots}/${info.project.name}-blog-improved.png` });
  await page.getByRole('searchbox').fill('cartografo');
  await expect(page.locator('.blog-card')).toHaveCount(1);
  await page.locator('.blog-card a').click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Cartógrafo del Destino');
  await page.getByRole('link', { name: 'Volver a los artículos' }).click();
  await expect(page.getByRole('searchbox')).toHaveValue('cartografo');
  await page.getByRole('button', { name: 'Limpiar filtros' }).click();
  await page.getByRole('combobox').selectOption('nature');
  await expect(page.locator('.blog-card')).toHaveCount(content.posts.filter(post => post.deck_id === 'nature').length);
  await page.reload();
  await expect(page.getByRole('combobox')).toHaveValue('nature');
  await page.getByRole('searchbox').fill('zzzzzz');
  await expect(page.getByRole('heading', { name: 'No encontramos esa lectura' })).toBeVisible();
  await page.getByRole('button', { name: 'Ver todos los artículos' }).click();
  await expect(page.locator('.blog-card')).toHaveCount(content.posts.length);
  await noOverflow(page);
});

test('every article keeps its full title visible and links to a published card', async ({ page }, info) => {
  test.setTimeout(120000);
  for (const post of content.posts) {
    await page.goto(`/blog/${post.slug}`);
    const title = page.getByRole('heading', { level: 1 });
    await expect(title).toHaveText(post.title);
    const box = await title.boundingBox();
    const hero = await page.locator('.article-header').boundingBox();
    expect(box.y).toBeGreaterThanOrEqual(hero.y);
    expect(box.y + box.height).toBeLessThanOrEqual(hero.y + hero.height + 1);
    await noOverflow(page);
    if (post.card_id) {
      const card = content.cards.find(card => card.id === post.card_id);
      await page.getByRole('link', { name: 'Ver la carta de este artículo' }).click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(card.name);
    }
  }
  await page.goto(`/blog/${content.posts[0].slug}`);
  await page.screenshot({ path: `${shots}/${info.project.name}-article-heading.png` });
});

test('a Celtic spread works without AI and can be resumed after exploring its cards', async ({ page }, info) => {
  let requests = 0;
  page.on('request', request => { if (request.url().includes('/api/interpret.php')) requests++; });
  await page.goto('/spread/consult');
  await page.getByRole('button', { name: /Cruz Celta/ }).click();
  await page.getByRole('button', { name: 'Convocar Arcano', exact: true }).click();
  await expect(page.locator('.spread-reading li')).toHaveCount(10);
  expect(requests).toBe(0);
  const stored = await page.evaluate(() => localStorage.getItem('master_spread_data'));
  await page.getByRole('button', { name: 'Volver', exact: true }).click();
  await page.getByRole('button', { name: 'Volver a mi tirada de hoy', exact: true }).click();
  expect(await page.evaluate(() => localStorage.getItem('master_spread_data'))).toBe(stored);
  const first = page.locator('.spread-reading li').first();
  const name = await first.locator('h3').innerText();
  await first.getByRole('link').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
  await page.goBack();
  await expect(page.locator('.spread-reading li')).toHaveCount(10);
  expect(await page.evaluate(() => localStorage.getItem('master_spread_data'))).toBe(stored);
  await page.locator('.spread-reading').scrollIntoViewIfNeeded();
  await noOverflow(page);
  await page.screenshot({ path: `${shots}/${info.project.name}-spread-guide.png` });
});
