import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

await mkdir('.private/tests/engagement', { recursive: true });
await build({ entryPoints: ['src/lib/journalBackup.ts', 'src/lib/personalLibrary.ts'], outdir: '.private/tests/engagement', bundle: true, splitting: true, platform: 'node', format: 'esm' });
const backup = await import(pathToFileURL(resolve('.private/tests/engagement/journalBackup.js')));
const personal = await import(pathToFileURL(resolve('.private/tests/engagement/personalLibrary.js')));
const { cards } = JSON.parse(await readFile('src/data/deckSnapshot.json', 'utf8'));
const values = new Map();
const events = new EventTarget();
globalThis.window = { localStorage: { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }, dispatchEvent: event => events.dispatchEvent(event), addEventListener: (...args) => events.addEventListener(...args), removeEventListener: (...args) => events.removeEventListener(...args) };
const entry = (overrides = {}) => ({ cardId: 'nature-rio', cardName: 'El Río', deckId: 'nature', image: 'https://untrusted.example/tracker.gif', date: '2026-09-17T10:00:00Z', lens: 'present', note: 'Una nota privada.', ...overrides });
const sample = (overrides = {}) => ({ app: 'oraculo-luz-rey', version: 1, exportedAt: '2026-09-17T11:00:00Z', entries: [entry()], library: { favorites: ['nature-1'], steps: { semilla: { note: 'Mi primera idea.', completedAt: '2026-09-17T09:00:00Z' } } }, ...overrides });
const decode = value => backup.decodeJournalBackup(JSON.stringify(value), cards);
test.beforeEach(() => values.clear());

test('backups restore canonical cards and retain retired-card notes without trusting image URLs', () => {
  const decoded = decode(sample({ entries: [entry({ cardId: 'nature-1' }), entry({ cardId: 'retired-card', cardName: 'Retirada' })] }));
  assert.equal(decoded.entries[0].cardId, 'nature-rio');
  assert.equal(decoded.entries[0].image, cards.find(card => card.id === 'nature-rio').image);
  assert.equal(decoded.entries[1].note, 'Una nota privada.');
  assert.equal(decoded.entries[1].image, '/card-back.svg');
  assert.deepEqual(decoded.library.favorites, ['nature-rio']);
});

test('invalid backups cannot reach the restore stage or change existing notes', () => {
  values.set('oracle_shadow_journal', JSON.stringify([entry()]));
  for (const invalid of [sample({ version: 2 }), sample({ entries: [entry({ date: 'invalid' })] }), sample({ entries: [entry({ note: 'x'.repeat(1001) })] }), sample({ entries: [entry({ cardId: '../private' })] }), sample({ library: { favorites: [], steps: { fake: { note: '', completedAt: null } } } }), sample({ entries: Array(366).fill(entry()) })]) assert.throws(() => decode(invalid));
  assert.throws(() => backup.decodeJournalBackup('{bad JSON', cards));
  assert.throws(() => backup.decodeJournalBackup(' '.repeat(2_000_001), cards));
  assert.equal(JSON.parse(values.get('oracle_shadow_journal'))[0].note, 'Una nota privada.');
});

test('merge is idempotent, matches equivalent timestamps, fills blanks and keeps current conflicts', () => {
  const incoming = decode(sample({ entries: [entry(), entry({ cardId: 'nature-semilla', date: '2026-09-16T10:00:00Z', note: 'Restaurada' })] }));
  const current = [entry({ date: '2026-09-17T12:00:00+02:00', note: 'Mi versión actual' }), entry({ cardId: 'nature-semilla', date: '2026-09-16T10:00:00Z', note: '' })];
  const state = { favorites: ['nature-micelio'], steps: { semilla: { note: 'Idea actual', completedAt: null } } };
  const merged = backup.previewJournalRestore(incoming, current, state);
  assert.equal(merged.added, 0);
  assert.equal(merged.keptNotes, 2);
  assert.equal(merged.entries[0].note, 'Mi versión actual');
  assert.equal(merged.entries[1].note, 'Restaurada');
  assert.equal(current[1].note, '', 'Preview must not mutate live notes');
  assert.deepEqual(merged.library.favorites, ['nature-micelio', 'nature-rio']);
  assert.equal(merged.library.steps.semilla.note, 'Idea actual');
  assert.ok(merged.library.steps.semilla.completedAt);
  const again = backup.previewJournalRestore(incoming, merged.entries, merged.library);
  assert.deepEqual(again.entries, merged.entries);
  assert.deepEqual(again.library, merged.library);
});

test('retention never deletes existing entries to make room for an imported backup', () => {
  const current = Array.from({ length: 365 }, (_, i) => entry({ cardId: `old-${i}`, note: `Keep ${i}` }));
  const merged = backup.previewJournalRestore(decode(sample()), current, personal.emptyLibrary());
  assert.equal(merged.omitted, 1);
  assert.equal(merged.added, 0);
  assert.equal(merged.entries.length, 365);
  assert.ok(merged.entries.some(item => item.note === 'Keep 364'));
});

test('favorites and journey survive export and restore without touching the daily draw', () => {
  values.set('daily_draw_data', 'unchanged');
  personal.toggleFavorite('nature-1');
  personal.toggleFavorite('nature-rio');
  assert.deepEqual(personal.getPersonalLibrary().favorites, []);
  personal.toggleFavorite('nature-micelio');
  personal.updateJourneyStep('semilla', { note: 'Probar diez minutos.', completedAt: '2026-09-17T10:00:00Z' });
  values.set('oracle_shadow_journal', JSON.stringify([entry()]));
  const exported = backup.createJournalBackup();
  values.delete('oracle_shadow_journal'); values.delete(personal.PERSONAL_KEY);
  assert.equal(backup.restoreJournalBackup(decode(exported)).persistent, true);
  assert.equal(backup.createJournalBackup().entries[0].note, 'Una nota privada.');
  assert.equal(personal.getPersonalLibrary().steps.semilla.note, 'Probar diez minutos.');
  assert.equal(values.get('daily_draw_data'), 'unchanged');
});

test('malformed personal state is safe and unknown steps cannot be saved', () => {
  assert.deepEqual(personal.parsePersonalLibrary('{broken'), personal.emptyLibrary());
  const parsed = personal.parsePersonalLibrary(JSON.stringify({ favorites: ['nature-1', 'nature-rio', 23], steps: { semilla: { note: 'x'.repeat(2300), completedAt: 'bad' }, unknown: { note: 'ignore' } } }));
  assert.deepEqual(parsed.favorites, ['nature-rio']);
  assert.equal(parsed.steps.semilla.note.length, 2000);
  assert.equal(parsed.steps.semilla.completedAt, null);
  assert.equal(parsed.steps.unknown, undefined);
  assert.equal(personal.updateJourneyStep('unknown', { note: 'ignore' }), false);
});

test('restore reports session-only storage when the browser denies persistence', () => {
  const original = window.localStorage;
  window.localStorage = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  try {
    assert.equal(backup.restoreJournalBackup(decode(sample())).persistent, false);
    assert.equal(backup.createJournalBackup().entries[0].note, 'Una nota privada.');
  } finally { window.localStorage = original; }
});
