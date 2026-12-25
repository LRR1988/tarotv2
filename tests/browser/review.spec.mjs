import { test, expect } from '@playwright/test';
import { readFile, mkdir, readdir } from 'node:fs/promises';

const snapshot = { ...JSON.parse(await readFile('src/data/deckSnapshot.json', 'utf8')), ...JSON.parse(await readFile('src/data/blogSnapshot.json', 'utf8')) };
const nature = snapshot.cards.find(card => card.name === 'El Bosque');
const hermit = snapshot.cards.find(card => card.id.includes('ermita'));
const post = snapshot.posts[0];
const shots = '.private/browser/screenshots';
const routes = ['/', '/daily-card', '/oracle', '/archive', `/archive/${nature.id}`, '/spread/knowledge', '/spread/consult', '/spread/archive', `/spread/archive/${hermit.id}`, '/horoscope', '/horoscope/guide', '/moon', '/history', '/meditation', '/guide', '/blog', `/blog/${post.slug}`, '/about', '/contact', '/privacy', '/cookies', '/editorial'];

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.testErrors = errors;
  // Deterministic backend fixtures; no messages or generated content are written remotely.
  await page.route('**/*.supabase.co/**', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/api/interpret.php', route => route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"interpretation_unavailable"}' }));
  await mkdir(shots, { recursive: true });
});
test.afterEach(async ({ page }) => { expect(page.testErrors).toEqual([]); });

async function screenshot(page, name, info) {
  for (const image of await page.locator('img').all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${shots}/${info.project.name}-${name}.png`, fullPage: true });
}
async function noOverflow(page) {
  const widths = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
  expect(widths.document).toBeLessThanOrEqual(widths.viewport + 1);
}
async function drawDaily(page) {
  await page.goto('/daily-card');
  await page.getByRole('button', { name: 'Descubrir mi carta', exact: true }).click();
  await expect(page.locator('.card-reveal-view h2').first()).toBeVisible();
  return page.locator('.card-reveal-view h2').first().innerText();
}

test('public routes render, load images and remain within the viewport', async ({ page }, info) => {
  test.setTimeout(120000);
  for (const path of routes) {
    await test.step(path, async () => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await noOverflow(page);
      await expect.poll(() => page.locator('img').evaluateAll(images => images.filter(img => {
        const r = img.getBoundingClientRect();
        return r.top < innerHeight && r.bottom > 0 && (!img.complete || img.naturalWidth === 0);
      }).map(img => img.getAttribute('src')))).toEqual([]);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new URL(path, 'https://oraculoluzrey.com').href);
      if (['/', '/daily-card', '/spread/consult', `/archive/${nature.id}`, '/contact'].includes(path)) await screenshot(page, path === '/' ? 'home' : path.replaceAll('/', '-'), info);
    });
  }
});

test('library search, filters, card navigation and Unicode canonical URLs', async ({ page }, info) => {
  await page.goto('/archive');
  await page.getByRole('searchbox').fill('bosque');
  await expect(page.locator('.library-card')).toHaveCount(1);
  await page.locator('.library-card').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('El Bosque');
  await page.getByRole('link', { name: /Volver a la biblioteca/ }).click();
  await page.getByRole('searchbox').fill('');
  await page.getByRole('combobox').selectOption('monsters');
  await expect(page.locator('.library-card')).toHaveCount(30);
  await page.getByRole('searchbox').fill('zzzzz');
  await expect(page.getByText(/No hay cartas con ese nombre/)).toBeVisible();
  await page.goto('/spread/archive');
  await page.getByRole('searchbox').fill('Ermitaño');
  await page.locator('.library-card').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(hermit.name);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new URL(`/spread/archive/${hermit.id}`, 'https://oraculoluzrey.com').href);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(hermit.name);
  await screenshot(page, 'tarot-card', info);
});

test('daily card survives reload, appears in history and synchronizes between tabs', async ({ page, context }, info) => {
  await page.goto('/daily-card');
  await expect(page.getByRole('button', { name: 'Descubrir mi carta', exact: true })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('daily_draw_data'))).toBeNull();
  const second = await context.newPage();
  await second.goto('/daily-card');
  await expect(second.getByRole('button', { name: 'Descubrir mi carta', exact: true })).toBeVisible();
  await page.bringToFront();
  const name = await drawDaily(page);
  await expect(second.locator('.card-reveal-view h2').first()).toHaveText(name);
  await second.close();
  const stored = await page.evaluate(() => localStorage.getItem('daily_draw_data'));
  await page.reload();
  await expect(page.locator('.card-reveal-view h2').first()).toHaveText(name);
  expect(await page.evaluate(() => localStorage.getItem('daily_draw_data'))).toBe(stored);
  await screenshot(page, 'daily-result', info);
  await page.goto('/history');
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
});

test('invalid stored records recover instead of trapping the visitor', async ({ page }) => {
  for (const saved of ['{invalid-json', JSON.stringify({ cardId: 'removed-card', deckId: 'nature', timestamp: Date.now(), lens: 'present' })]) {
    await page.goto('/daily-card');
    await page.evaluate(value => { localStorage.setItem('daily_draw_data', value); localStorage.setItem('oracle_shadow_journal', '{bad-json'); }, saved);
    await page.reload();
    await page.getByRole('button', { name: 'Descubrir mi carta', exact: true }).click();
    await expect(page.locator('.card-reveal-view h2').first()).toBeVisible();
  }
});

test('storage-denied browsing still permits a reading', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Blocked', 'SecurityError'); } }); });
  await drawDaily(page);
});

test('the daily card unlocks at midnight without reloading', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-09-16T21:59:50Z') });
  await drawDaily(page);
  await page.clock.fastForward(15000);
  await expect(page.getByRole('button', { name: 'Descubrir mi carta', exact: true })).toBeVisible();
});

for (const [spread, count] of [['Fórmula Maestra', 1], ['Cruz Celta', 10], ['Tirada de Roles', 4]]) {
  test(`${spread}: draw, preserve cards when AI fails, and restore the reading`, async ({ page }, info) => {
    await page.goto('/spread/consult');
    for (const tab of await page.locator('.spread-tabs button').all()) {
      const box = await tab.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width);
    }
    await page.getByRole('button', { name: new RegExp(spread) }).click();
    await page.getByRole('textbox').fill('¿Cómo puedo organizar mejor mi día?');
    await page.getByRole('button', { name: 'Convocar Arcano', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('La interpretación con IA no está disponible');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('master_spread_data')));
    expect(saved.cards).toHaveLength(count);
    expect(new Set(saved.cards.map(card => card.id)).size).toBe(count);
    await noOverflow(page);
    await screenshot(page, `spread-${count}`, info);
    await page.reload();
    await expect(page.getByRole('heading', { name: spread, exact: true })).toBeVisible();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('master_spread_data')).cards.map(card => card.id))).toEqual(saved.cards.map(card => card.id));
    await expect(page.getByRole('textbox')).toHaveValue(saved.query);
  });
}

test('mobile navigation closes after choosing a page and with Escape', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Mobile navigation');
  await page.goto('/');
  await page.getByRole('button', { name: 'Abrir menú' }).click();
  await page.locator('#main-navigation').getByRole('link', { name: 'Mi carta de hoy' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tu carta de hoy');
  await expect(page.getByRole('button', { name: 'Abrir menú' })).toBeVisible();
  await page.getByRole('button', { name: 'Abrir menú' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Abrir menú' })).toBeVisible();
});

test('tablet layout starts with readable content, not a full-screen sidebar', async ({ page, isMobile }, info) => {
  test.skip(isMobile, 'Desktop context resized to tablet');
  for (const width of [1024, 820, 768, 360, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect((await page.locator('main').boundingBox()).y).toBeLessThan(150);
    await noOverflow(page);
    const cta = await page.getByRole('link', { name: 'Descubrir mi carta de hoy', exact: true }).boundingBox();
    expect(cta.x).toBeGreaterThanOrEqual(0);
    expect(cta.x + cta.width).toBeLessThanOrEqual(width);
    await screenshot(page, `width-${width}`, info);
  }
});

test('unknown URLs show a noindex error page', async ({ page }) => {
  for (const path of ['/does-not-exist', '/archive/missing', '/spread/unknown', '/blog/missing']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Esta página no está aquí|no encontrad/i);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,follow');
  }
});

test('symbolic sign reading works without a daily feed and preserves its tarot card', async ({ page }, info) => {
  await page.route('**/*.supabase.co/rest/v1/horoscopes**', () => { throw new Error('The fixed collection must not request an obsolete daily feed'); });
  await page.goto('/horoscope');
  await page.getByRole('heading', { name: 'Aries', exact: true }).click();
  await expect(page.getByText('Lectura simbólica sin fecha · Edición del 16/11/2026')).toBeVisible();
  await expect(page.getByText(/La imagen del comienzo invita/)).toBeVisible();
  await page.getByRole('button', { name: 'Ampliar con Tarot', exact: true }).first().click();
  await expect(page.getByRole('status')).toContainText('La interpretación adicional no está disponible');
  const card = await page.locator('.card-reveal-view h2').first().innerText();
  await screenshot(page, 'horoscope-expansion', info);
  await page.reload();
  await page.getByRole('heading', { name: 'Aries', exact: true }).click();
  await page.getByRole('button', { name: 'Ver Consejo de Hoy', exact: true }).click();
  await expect(page.locator('.card-reveal-view h2').first()).toHaveText(card);
});

test('the daily limit dialog closes with Escape and returns keyboard focus', async ({ page }) => {
  await page.addInitScript(card => { localStorage.setItem('daily_draw_data', JSON.stringify({ cardId: card.id, deckId: 'nature', timestamp: Date.now(), lens: 'present' })); }, nature);
  await page.goto('/oracle');
  const deck = page.locator('.deck-card').filter({ has: page.getByRole('heading', { name: /Bestiario/i }) });
  await deck.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(deck).toBeFocused();
});

test('closing a tarot expansion while it draws does not reopen it later', async ({ page }) => {
  await page.clock.install();
  await page.route('**/*.supabase.co/rest/v1/horoscopes**', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ sign: 'Aries', date: '2026-09-16', health: 'Texto de prueba.', money: 'Texto de prueba.', love: 'Texto de prueba.', energy: 'Texto de prueba.' }) }));
  await page.goto('/horoscope');
  await page.getByRole('button', { name: /^♈ Aries/ }).click();
  await page.getByRole('button', { name: 'Ampliar con Tarot', exact: true }).first().click();
  await expect(page.getByRole('dialog', { name: 'Consejo del tarot' })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar consejo', exact: true }).click();
  await page.clock.fastForward(3000);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Ver Consejo de Hoy' })).toBeVisible();
});

test('a successful interpretation is displayed and restored with the same cards', async ({ page }) => {
  const interpretation = 'Interpretación de prueba: observa qué puedes ordenar hoy.';
  let request;
  await page.route('**/api/interpret.php', route => { request = route.request().postDataJSON(); return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ text: interpretation }) }); });
  await page.goto('/spread/consult');
  await page.getByRole('button', { name: /Fórmula Maestra/ }).click();
  await page.getByRole('textbox').fill('¿Cómo organizar mi día?');
  await page.getByRole('button', { name: 'Convocar Arcano', exact: true }).click();
  await expect(page.getByText(interpretation)).toBeVisible();
  expect(request.kind).toBe('spread');
  expect(request.cardIds).toHaveLength(1);
  await page.reload();
  await expect(page.getByText(interpretation)).toBeVisible();
});

test('all local card images can actually be decoded by a browser', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Asset validation needs one browser context');
  test.setTimeout(120000);
  async function imagesAt(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    return (await Promise.all(entries.map(entry => entry.isDirectory() ? imagesAt(`${directory}/${entry.name}`) : `${directory}/${entry.name}`))).flat();
  }
  const urls = (await imagesAt('public/assets')).filter(path => /\.(webp|png|jpg)$/.test(path)).map(path => path.replace('public', ''));
  await page.goto('/');
  const failures = await page.evaluate(async urls => {
    const failures = [];
    for (let start = 0; start < urls.length; start += 6) await Promise.all(urls.slice(start, start + 6).map(async url => {
      const image = new Image(); image.src = url;
      try { await image.decode(); } catch { failures.push(url); }
    }));
    return failures;
  }, urls);
  expect(failures).toEqual([]);
});
