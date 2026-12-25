import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

await mkdir('.private/tests', { recursive: true });
await build({ entryPoints: ['src/lib/storage.ts', 'src/lib/moonService.ts', 'src/lib/historyService.ts'], outdir: '.private/tests', bundle: true, platform: 'node', format: 'esm' });
const storage = await import(pathToFileURL(resolve('.private/tests/storage.js')));
const moon = await import(pathToFileURL(resolve('.private/tests/moonService.js')));
const history = await import(pathToFileURL(resolve('.private/tests/historyService.js')));
const values = new Map();
const events = new EventTarget();
globalThis.window = { localStorage: { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }, dispatchEvent: event => events.dispatchEvent(event), addEventListener: (...args) => events.addEventListener(...args), removeEventListener: (...args) => events.removeEventListener(...args) };

test('corrupt browser data does not break a reading', () => {
  values.set('corrupt', '{unfinished');
  assert.deepEqual(storage.readStored('corrupt', []), []);
  values.set('wrong-shape', '"not-an-array"');
  assert.deepEqual(storage.readStored('wrong-shape', [], Array.isArray), []);
});
test('successful storage changes notify subscribers and clearing it is respected', () => {
  let calls = 0;
  const unsubscribe = storage.subscribeStorage(() => calls++);
  storage.writeStored('draw', { id: 'one' });
  assert.deepEqual(storage.readStored('draw', null), { id: 'one' });
  assert.equal(calls, 1);
  values.delete('draw');
  assert.equal(storage.readStorage('draw'), null);
  unsubscribe();
});
test('storage-denied browsers retain the reading for this session', () => {
  const original = window.localStorage;
  window.localStorage = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  storage.writeStored('blocked-draw', { id: 'saved-in-memory' });
  assert.deepEqual(storage.readStored('blocked-draw', null), { id: 'saved-in-memory' });
  window.localStorage = original;
});
test('day boundary unlocks readings at local midnight, not after 24 hours', () => {
  const before = new Date(2026, 8, 16, 23, 59, 59).getTime();
  const after = new Date(2026, 8, 17, 0, 0, 0).getTime();
  assert.equal(storage.untilMidnight(before), 1000);
  assert.equal(storage.isSameDay(before, after), false);
  assert.equal(storage.isSameDay(before, before - 1000), true);
  assert.equal(storage.localDateKey(new Date(2026, 0, 2)), '2026-01-02');
});
test('a repeated card on a different day remains in the journal', () => {
  const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
  values.set('oracle_shadow_journal', JSON.stringify([{ cardId: 'same', cardName: 'Same', image: '', date: yesterday.toISOString(), deckId: 'nature', lens: 'present' }]));
  history.saveToHistory({ id: 'same', name: 'Same', image: '', deck_id: 'nature' }, 'present');
  assert.equal(history.getHistory().length, 2);
});
test('lunar calculation follows days rather than milliseconds mistaken for seconds', () => {
  assert.equal(moon.getMoonPhase(new Date('2000-01-06T18:14:00Z')).name, 'Luna Nueva');
  assert.equal(moon.getMoonPhase(new Date('2000-01-21T18:14:00Z')).name, 'Luna Llena');
  assert.equal(moon.getMoonPhase(new Date('2000-01-06T18:15:00Z')).name, 'Luna Nueva');
});

test('journal keeps valid legacy entries when another entry has an invalid date', () => {
  const valid = { cardId: 'one', cardName: 'One', image: '', date: '2026-09-16T10:00:00Z', deckId: 'nature', lens: 'present' };
  const entries = history.parseHistory(JSON.stringify([valid, { ...valid, date: 'broken' }, null]));
  assert.equal(entries.length, 1);
  assert.equal(entries[0].note, '');
});

test('updating a daily record preserves its note, date and earlier days', () => {
  values.set(history.HISTORY_KEY, '[]');
  const card = { id: 'keep-note', name: 'A card', image: '', deck_id: 'nature' };
  history.saveToHistory(card, 'present');
  const first = history.getHistory()[0];
  assert.equal(history.updateHistoryNote(card.id, first.date, 'Una reflexión privada.'), 'saved');
  history.saveToHistory(card, 'future');
  const saved = history.getHistory();
  assert.equal(saved.length, 1);
  assert.equal(saved[0].note, 'Una reflexión privada.');
  assert.equal(saved[0].date, first.date);
  assert.equal(saved[0].lens, 'future');
  assert.equal(history.updateHistoryNote('missing', first.date, 'cannot create'), 'missing');
  assert.match(history.historyAsText(saved, 'es'), /Una reflexión privada\./);
  assert.match(history.historyAsText(saved, 'es'), /Futuro/);
});

test('journal retention preserves 365 recent entries and limits note size', () => {
  const entries = Array.from({ length: 365 }, (_, i) => ({ cardId: `card-${i}`, cardName: `Card ${i}`, image: '', date: new Date(2025, 0, 1 + i).toISOString(), deckId: 'nature', lens: 'present' })).reverse();
  values.set(history.HISTORY_KEY, JSON.stringify(entries));
  history.saveToHistory({ id: 'new', name: 'New', image: '', deck_id: 'nature' }, 'present');
  const saved = history.getHistory();
  assert.equal(saved.length, 365);
  assert.equal(saved[0].cardId, 'new');
  assert.equal(saved.at(-1).cardId, 'card-1');
  history.updateHistoryNote('new', saved[0].date, 'x'.repeat(1200));
  assert.equal(history.getHistory()[0].note.length, 1000);
});

test('merging a legacy duplicate retains the date and private note without creating another entry', () => {
  const date = new Date().toISOString();
  const entry = { cardId: 'nature-1', cardName: 'El Rio', image: '', date, deckId: 'nature', lens: 'past', note: 'Un recuerdo que quiero conservar.' };
  values.set(history.HISTORY_KEY, JSON.stringify([entry]));
  history.saveToHistory({ id: 'nature-rio', name: 'El Río', image: '', deck_id: 'nature' }, 'future');
  const saved = history.getHistory();
  assert.equal(saved.length, 1);
  assert.equal(saved[0].cardId, 'nature-rio');
  assert.equal(saved[0].date, date);
  assert.equal(saved[0].note, entry.note);
  assert.equal(history.updateHistoryNote('nature-rio', date, 'La nota sigue siendo editable.'), 'saved');
});
