import { test, expect } from '@playwright/test';
import { readFile, mkdir } from 'node:fs/promises';

const { cards } = JSON.parse(await readFile('src/data/deckSnapshot.json', 'utf8'));
const aliases = JSON.parse(await readFile('src/data/cardAliases.json', 'utf8'));
const shots = '.private/browser/screenshots';

test.beforeEach(async ({ page }) => {
  page.testErrors = [];
  page.on('pageerror', error => page.testErrors.push(error.message));
  await page.route('**/*.supabase.co/**', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/api/interpret.php', route => route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"interpretation_unavailable"}' }));
  await mkdir(shots, { recursive: true });
});
test.afterEach(async ({ page }) => { expect(page.testErrors).toEqual([]); });

for (const id of ['nature-micelio', 'monsters-hidra']) {
  test(`new local card ${id} can be found, drawn, restored and saved in the journal`, async ({ page }, info) => {
    test.setTimeout(90000);
    const card = cards.find(item => item.id === id);
    const deckCards = cards.filter(item => item.deck_id === card.deck_id);
    await page.goto('/archive');
    await page.getByRole('combobox').selectOption(card.deck_id);
    await expect(page.locator('.library-card')).toHaveCount(30);
    await page.getByRole('searchbox').fill(card.name);
    await expect(page.locator('.library-card')).toHaveCount(1);
    await page.locator('.library-card').click();
    await expect(page).toHaveURL(new RegExp(`/archive/${id}$`));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(card.name);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://oraculoluzrey.com/archive/${id}`);
    for (const lens of ['past', 'present', 'future']) {
      await expect(page.getByText(card[`interpretation_${lens}`], { exact: true })).toBeVisible();
      await expect(page.getByText(card[`question_${lens}`], { exact: true })).toBeVisible();
    }
    const art = page.locator('.detail-art');
    await expect(art).toHaveAttribute('src', new URL(card.image).pathname);
    await expect.poll(() => art.evaluate(img => img.complete && img.naturalWidth === 1024 && img.naturalHeight === 1536)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.screenshot({ path: `${shots}/${info.project.name}-${id}-detail.png`, fullPage: true });

    await page.goto('/oracle');
    // Exercise a real draw with controlled randomness, rather than inject a saved card.
    await page.evaluate(value => { Math.random = () => value; }, (deckCards.findIndex(item => item.id === id) + 0.5) / deckCards.length);
    await page.locator('.deck-card').filter({ hasText: card.deck_id === 'nature' ? 'Naturaleza' : 'Bestiario' }).click();
    await expect(page.locator('.card-reveal-view h2')).toHaveText(card.name);
    const stored = await page.evaluate(() => localStorage.getItem('daily_draw_data'));
    const draw = JSON.parse(stored);
    expect(draw.cardId).toBe(id);
    await page.goto('/daily-card');
    await page.reload();
    await expect(page.locator('.card-reveal-view h2')).toHaveText(card.name);
    await expect(page.getByText(card[`question_${draw.lens}`], { exact: true })).toBeVisible();
    await expect(page.getByText(card.challenge_present, { exact: true })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('daily_draw_data'))).toBe(stored);
    await page.screenshot({ path: `${shots}/${info.project.name}-${id}-reading.png`, fullPage: true });

    await page.getByRole('link', { name: 'Escribir en mi diario' }).click();
    const note = `Mi reflexión sobre ${card.name}.`;
    await page.getByRole('textbox').fill(note);
    await page.reload();
    await expect(page.getByRole('textbox')).toHaveValue(note);
    await expect(page.locator('.journal-art img')).toHaveAttribute('src', new URL(card.image).pathname);
    await page.locator('.journal-entry h2 a').click();
    await expect(page).toHaveURL(new RegExp(`/archive/${id}$`));
  });
}

test('duplicate cards disappear from the library while their old links reach the reviewed card', async ({ page }) => {
  await page.goto('/archive');
  await expect(page.locator('.library-card')).toHaveCount(120);
  for (const [oldId, newId] of Object.entries(aliases)) {
    const card = cards.find(item => item.id === newId);
    await expect(page.locator(`.library-card[href="/archive/${oldId}"]`)).toHaveCount(0);
    await expect(page.locator(`.library-card[href="/archive/${newId}"]`)).toHaveCount(1);
    await page.goto(`/archive/${oldId}`);
    await expect(page).toHaveURL(new RegExp(`/archive/${newId}$`));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(card.name);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://oraculoluzrey.com/archive/${newId}`);
    await expect(page.getByText(card.question_present, { exact: true })).toBeVisible();
    await page.goto('/archive');
  }
});

for (const lens of ['past', 'present', 'future']) {
  test(`a saved legacy daily card keeps its date and shows the ${lens} question and practice`, async ({ page }, info) => {
    const card = cards.find(item => item.id === 'nature-rio');
    await page.goto('/daily-card');
    const stored = await page.evaluate(({ lens }) => {
      const value = JSON.stringify({ cardId: 'nature-1', deckId: 'nature', lens, timestamp: Date.now() });
      localStorage.setItem('daily_draw_data', value);
      return value;
    }, { lens });
    await page.reload();
    await expect(page.locator('.card-reveal-view h2')).toHaveText(card.name);
    await expect(page.getByText(card[`interpretation_${lens}`], { exact: true })).toBeVisible();
    await expect(page.getByText(card[`question_${lens}`], { exact: true })).toBeVisible();
    await expect(page.getByText(card.challenge_present, { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Descubrir mi carta', exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('daily_draw_data'))).toBe(stored);
    await page.getByText('Matices de esta carta', { exact: true }).click();
    await expect(page.getByText(card.daily_description, { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    if (lens === 'present') {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: `${shots}/${info.project.name}-editorial-daily.png`, fullPage: true });
    }
  });
}

test('a journal entry for the old Phoenix keeps its note and opens the canonical card', async ({ page }) => {
  await page.goto('/history');
  const saved = await page.evaluate(() => {
    const value = JSON.stringify([{ cardId: 'monsters-1', cardName: 'El Fenix', image: '/card-back.svg', date: new Date().toISOString(), deckId: 'monsters', lens: 'present', note: 'Esta nota precede a la revisión.' }]);
    localStorage.setItem('oracle_shadow_journal', value);
    return value;
  });
  await page.reload();
  await expect(page.getByRole('textbox')).toHaveValue('Esta nota precede a la revisión.');
  await page.locator('.journal-entry h2 a').click();
  await expect(page).toHaveURL(/\/archive\/monsters-fenix$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('El Fénix');
  expect(await page.evaluate(() => localStorage.getItem('oracle_shadow_journal'))).toBe(saved);
});

test('saved tarot selections display current copy without rewriting their saved date or query', async ({ page }) => {
  const card = cards.find(item => item.id === 'tarot_rey_copas');
  await page.goto('/spread/consult');
  const saved = await page.evaluate(card => {
    const value = JSON.stringify({ spreadId: 'formula', cards: [{ ...card, interpretation_present: 'Texto antiguo que debe reemplazarse al mostrar la carta.' }], query: 'Una pregunta guardada', interpretation: null, timestamp: Date.now() });
    localStorage.setItem('master_spread_data', value);
    return value;
  }, card);
  await page.reload();
  await expect(page.locator('.spread-reading')).toBeVisible();
  await expect(page.locator('.spread-reading').getByText(card.interpretation_present, { exact: true })).toBeVisible();
  await expect(page.locator('.spread-reading').getByText(card.question_present, { exact: true })).toBeVisible();
  await expect(page.getByText('Texto antiguo que debe reemplazarse al mostrar la carta.', { exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('master_spread_data'))).toBe(saved);
});

test('similar emotions link to their distinct meanings and all four kings have their own focus', async ({ page }, info) => {
  await page.goto('/archive/emotions-calm');
  await expect(page.locator('.related-cards').getByRole('link', { name: 'La Serenidad' })).toBeVisible();
  await page.locator('.related-cards').getByRole('link', { name: 'La Serenidad' }).click();
  const serenity = cards.find(card => card.id === 'emotions-serenity');
  await expect(page.getByText(serenity.question_present, { exact: true })).toBeVisible();
  for (const suit of ['bastos', 'copas', 'espadas', 'oros']) {
    const king = cards.find(card => card.id === `tarot_rey_${suit}`);
    await page.goto(`/spread/archive/${king.id}`);
    await expect(page.getByText(king.focus, { exact: true })).toBeVisible();
    await expect(page.getByText(king.question_present, { exact: true })).toBeVisible();
    await expect(page.locator('.related-cards a')).toHaveCount(3);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }
  await page.screenshot({ path: `${shots}/${info.project.name}-editorial-king.png`, fullPage: true });
});

test('the corrected Nine of Swords and Librarian have their own working artwork', async ({ page }, info) => {
  for (const [id, path] of [
    ['tarot_9_espadas', '/assets/cards/espadas/nueveespadas-v2.webp'],
    ['trades-life-librarian', '/assets/cards/trades/bibliotecariovidas.webp'],
  ]) {
    const route = id.startsWith('tarot_') ? '/spread/archive/' : '/archive/';
    await page.goto(route + id);
    const artwork = page.locator('.detail-art');
    await expect(artwork).toHaveAttribute('src', path);
    await expect.poll(() => artwork.evaluate(image => image.complete && image.naturalWidth === 1024 && image.naturalHeight === 1536)).toBe(true);
    await page.screenshot({ path: `${shots}/${info.project.name}-${id}-corrected.png` });
  }
  await page.goto('/history');
  const stored = await page.evaluate(() => {
    const value = JSON.stringify([{ cardId: 'trades-life-librarian', cardName: 'El Bibliotecario de Vidas', image: 'https://oraculoluzrey.com/assets/cards/trades/cartografodestino.webp', date: new Date().toISOString(), deckId: 'trades', lens: 'past', note: 'Una nota anterior.' }]);
    localStorage.setItem('oracle_shadow_journal', value);
    return value;
  });
  await page.reload();
  await expect(page.locator('.journal-art img')).toHaveAttribute('src', '/assets/cards/trades/bibliotecariovidas.webp');
  await expect(page.getByRole('textbox')).toHaveValue('Una nota anterior.');
  expect(await page.evaluate(() => localStorage.getItem('oracle_shadow_journal'))).toBe(stored);
});
