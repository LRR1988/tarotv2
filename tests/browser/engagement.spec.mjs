import { test, expect } from '@playwright/test';
import { mkdir, readFile } from 'node:fs/promises';

const { cards } = JSON.parse(await readFile('src/data/deckSnapshot.json', 'utf8'));
const shots = '.private/browser/screenshots';
const note = 'Una reflexión privada que no debe aparecer en una imagen compartida.';
test.beforeEach(async ({ page }) => {
  page.testErrors = [];
  page.on('pageerror', error => page.testErrors.push(error.message));
  await page.route('**/*.supabase.co/**', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/api/interpret.php', route => route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"interpretation_unavailable"}' }));
  await mkdir(shots, { recursive: true });
});
test.afterEach(async ({ page }) => { expect(page.testErrors).toEqual([]); });
const noOverflow = async page => expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);

test('share exports both PNG formats, supports keyboard dismissal and downloads when native sharing is absent', async ({ page }, info) => {
  test.setTimeout(90000);
  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: () => false, configurable: true }); });
  const card = [...cards].sort((a, b) => b.name.length - a.name.length)[0];
  await page.goto(`/archive/${card.id}`);
  const trigger = page.getByRole('button', { name: 'Compartir carta', exact: true });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Comparte otra perspectiva' });
  await expect(dialog).toBeVisible();
  for (const [format, height] of [['portrait', 1350], ['story', 1920]]) {
    await dialog.getByRole('combobox', { name: 'Formato' }).selectOption(format);
    await expect(dialog.getByRole('button', { name: 'Descargar imagen', exact: true })).toBeEnabled();
    const promise = page.waitForEvent('download');
    await dialog.getByRole('button', { name: format === 'portrait' ? 'Descargar imagen' : 'Compartir imagen', exact: true }).click();
    const file = await promise;
    const bytes = await readFile(await file.path());
    expect(bytes.subarray(1, 4).toString()).toBe('PNG');
    expect(bytes.readUInt32BE(16)).toBe(1080);
    expect(bytes.readUInt32BE(20)).toBe(height);
    expect(file.suggestedFilename()).toContain(format);
    await file.saveAs(`${shots}/${info.project.name}-share-${format}.png`);
  }
  await noOverflow(page);
  await page.screenshot({ path: `${shots}/${info.project.name}-share-dialog.png` });
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test('native share payload uses the selected reading and never journal notes; copy links is available', async ({ page }) => {
  const card = cards.find(item => item.id === 'nature-micelio');
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true });
    Object.defineProperty(navigator, 'share', { value: async data => { window.shared = { title: data.title, text: data.text, files: data.files.map(file => ({ name: file.name, type: file.type, size: file.size })) }; }, configurable: true });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { window.copied = text; } }, configurable: true });
  });
  await page.goto('/daily-card');
  await page.evaluate(({ card, note }) => {
    localStorage.setItem('daily_draw_data', JSON.stringify({ cardId: card.id, deckId: card.deck_id, lens: 'future', timestamp: Date.now() }));
    localStorage.setItem('oracle_shadow_journal', JSON.stringify([{ cardId: card.id, deckId: card.deck_id, cardName: card.name, image: card.image, date: new Date().toISOString(), lens: 'future', note }]));
  }, { card, note });
  await page.reload();
  await page.getByRole('button', { name: 'Compartir carta', exact: true }).click();
  await page.getByRole('button', { name: 'Compartir imagen', exact: true }).click();
  const shared = await page.evaluate(() => window.shared);
  expect(shared.text).toContain(card.question_future);
  expect(shared.text).not.toContain(note);
  expect(shared.text).toContain(`https://oraculoluzrey.com/archive/${card.id}`);
  expect(shared.files).toHaveLength(1);
  expect(shared.files[0].type).toBe('image/png');
  expect(shared.files[0].size).toBeGreaterThan(10000);
  await page.getByRole('button', { name: 'Copiar enlace de la carta' }).click();
  await expect(page.getByText('Enlace copiado.', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => window.copied)).toBe(`https://oraculoluzrey.com/archive/${card.id}`);
});

test('favorites persist and the album and weekly journal use actual saved readings', async ({ page }, info) => {
  await page.goto('/archive/nature-micelio');
  await page.getByRole('button', { name: 'Guardar favorita', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'En favoritas', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/history');
  await page.getByRole('button', { name: 'Favoritas', exact: true }).click();
  await expect(page.locator('.album-grid h3')).toHaveText('El Micelio');
  await page.screenshot({ path: `${shots}/${info.project.name}-favorites.png`, fullPage: true });
  await page.locator('.album-grid').getByRole('button', { name: 'En favoritas' }).click();
  await expect(page.locator('.album-grid')).toHaveCount(0);
  await page.goto('/daily-card');
  await page.getByRole('button', { name: 'Descubrir mi carta', exact: true }).click();
  await page.getByRole('link', { name: 'Escribir en mi diario' }).click();
  await page.getByRole('textbox').fill(note);
  await page.getByRole('button', { name: 'Mi semana', exact: true }).click();
  await expect(page.getByRole('textbox')).toHaveValue(note);
  await expect(page.locator('.weekly-reflection')).toContainText('Tienes 1 entrada en este periodo.');
  await page.getByRole('button', { name: 'Mi álbum', exact: true }).click();
  await expect(page.locator('.album-grid article')).toHaveCount(1);
  await noOverflow(page);
});

test('all seven journey steps save and resume without consuming or changing the daily card', async ({ page }, info) => {
  test.setTimeout(90000);
  await page.goto('/daily-card');
  await page.getByRole('button', { name: 'Descubrir mi carta', exact: true }).click();
  const draw = await page.evaluate(() => localStorage.getItem('daily_draw_data'));
  await page.goto('/journey');
  await page.getByRole('textbox', { name: 'Mi cuaderno de este paso' }).fill('Mi idea: dedicar diez minutos a dibujar.');
  await page.getByRole('button', { name: 'Marcar como completado', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Paso completado', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.journey-step h2')).toHaveText('Darle un tamaño posible');
  await page.reload();
  await expect(page.getByRole('textbox')).toHaveValue('Mi idea: dedicar diez minutos a dibujar.');
  await page.goto('/journey');
  await expect(page.locator('.journey-step h2')).toHaveText('Elegir una dirección');
  for (let step = 2; step <= 7; step++) {
    await page.getByRole('button', { name: 'Marcar como completado', exact: true }).click();
    if (step < 7) {
      await page.getByRole('button', { name: 'Siguiente paso' }).click();
      await expect(page.locator('.journey-step h2')).toBeFocused();
      await expect(page.locator('.journey-step h2')).toBeInViewport();
    }
  }
  await expect(page.getByRole('heading', { name: 'Tu recorrido está completo' })).toBeVisible();
  await expect(page.getByRole('progressbar')).toHaveAttribute('value', '7');
  expect(await page.evaluate(() => localStorage.getItem('daily_draw_data'))).toBe(draw);
  await page.goto('/journey?paso=4');
  await noOverflow(page);
  await page.screenshot({ path: `${shots}/${info.project.name}-journey.png`, fullPage: true });
});

test('a downloaded backup restores in an empty browser, merges twice safely and rejects corrupt input', async ({ page }, info) => {
  test.setTimeout(90000);
  await page.goto('/daily-card');
  await page.getByRole('button', { name: 'Descubrir mi carta', exact: true }).click();
  await page.getByRole('button', { name: 'Guardar favorita', exact: true }).click();
  await page.getByRole('link', { name: 'Escribir en mi diario' }).click();
  await page.getByRole('textbox').fill(note);
  await page.goto('/journey?paso=1');
  await page.getByRole('textbox').fill('La idea también viaja en la copia.');
  await page.getByRole('button', { name: 'Marcar como completado', exact: true }).click();
  await page.goto('/history');
  await page.locator('.backup-panel summary').click();
  const promise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar copia restaurable' }).click();
  const file = await promise;
  const buffer = await readFile(await file.path());
  const backup = JSON.parse(buffer.toString());
  expect(backup.entries[0].note).toBe(note);
  expect(backup.library.favorites).toHaveLength(1);
  expect(backup.library.steps.semilla.completedAt).toBeTruthy();
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.locator('.backup-panel summary').click();
  const upload = page.getByLabel('Archivo de copia del diario');
  await upload.setInputFiles({ name: 'mi-diario.json', mimeType: 'application/json', buffer });
  await expect(page.getByText(/1 entradas nuevas/)).toBeVisible();
  await page.getByRole('button', { name: 'Añadir esta copia' }).click();
  await expect(page.getByRole('textbox')).toHaveValue(note);
  await page.getByRole('textbox').fill('La nota actual tiene prioridad.');
  await upload.setInputFiles({ name: 'mi-diario.json', mimeType: 'application/json', buffer });
  await page.getByRole('button', { name: 'Añadir esta copia' }).click();
  await expect(page.getByRole('textbox')).toHaveValue('La nota actual tiene prioridad.');
  await expect(page.locator('.journal-entry')).toHaveCount(1);
  await upload.setInputFiles({ name: 'rota.json', mimeType: 'application/json', buffer: Buffer.from('{bad') });
  await expect(page.getByText(/No es una copia compatible/)).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveValue('La nota actual tiene prioridad.');
  await page.screenshot({ path: `${shots}/${info.project.name}-journal-backup.png`, fullPage: true });
  await page.goto('/journey?paso=1');
  await expect(page.getByRole('textbox')).toHaveValue('La idea también viaja en la copia.');
  await expect(page.getByRole('button', { name: 'Paso completado', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('the free notebook downloads a real PDF and new pages fit narrow screens', async ({ page }, info) => {
  await page.goto('/notebook');
  const promise = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Descargar mi cuaderno', exact: true }).click();
  const file = await promise;
  const bytes = await readFile(await file.path());
  expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');
  expect(bytes.length).toBeLessThan(6_000_000);
  await page.screenshot({ path: `${shots}/${info.project.name}-notebook.png`, fullPage: true });
  await page.setViewportSize({ width: 320, height: 800 });
  for (const path of ['/notebook', '/journey', '/history', '/']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await noOverflow(page);
  }
});
