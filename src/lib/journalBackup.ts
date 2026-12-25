import type { OracleCard } from '../data/oracles';
import { journey } from '../data/journey';
import { canonicalCardId } from './cardPaths';
import { getHistory, HISTORY_KEY, HISTORY_LIMIT, NOTE_LIMIT, type HistoryEntry } from './historyService';
import { emptyLibrary, getPersonalLibrary, JOURNEY_NOTE_LIMIT, PERSONAL_KEY, type PersonalLibrary } from './personalLibrary';
import { writeStored } from './storage';

export interface JournalBackup { app: 'oraculo-luz-rey'; version: 1; exportedAt: string; entries: HistoryEntry[]; library: PersonalLibrary }
export interface RestorePreview { entries: HistoryEntry[]; library: PersonalLibrary; added: number; keptNotes: number; omitted: number }
const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const validDate = (value: unknown): value is string => typeof value === 'string' && value.length < 60 && Number.isFinite(Date.parse(value));
const validId = (value: unknown): value is string => typeof value === 'string' && /^[\p{L}\d_-]{1,100}$/u.test(value);
const fail = (): never => { throw new Error('invalid_backup'); };

export function createJournalBackup(): JournalBackup {
  return { app: 'oraculo-luz-rey', version: 1, exportedAt: new Date().toISOString(), entries: getHistory(), library: getPersonalLibrary() };
}

export function decodeJournalBackup(text: string, cards: OracleCard[]): JournalBackup {
  if (text.length > 2_000_000) fail();
  const data: unknown = JSON.parse(text);
  if (!isObject(data) || data.app !== 'oraculo-luz-rey' || data.version !== 1 || !validDate(data.exportedAt) || !Array.isArray(data.entries) || data.entries.length > HISTORY_LIMIT || !isObject(data.library)) return fail();
  const catalog = new Map(cards.map(card => [card.id, card]));
  const entries: HistoryEntry[] = data.entries.map(entry => {
    if (!isObject(entry) || !validId(entry.cardId) || !validDate(entry.date) || typeof entry.note !== 'string' || entry.note.length > NOTE_LIMIT || !['past', 'present', 'future'].includes(String(entry.lens))) return fail();
    const card = catalog.get(canonicalCardId(entry.cardId));
    // Recover names and images from our catalog, never trust imported URLs.
    if (!card && (typeof entry.cardName !== 'string' || entry.cardName.length > 200 || typeof entry.deckId !== 'string' || entry.deckId.length > 100)) return fail();
    // Keep notes for retired cards, with a local placeholder instead of the imported image.
    return { cardId: card?.id ?? canonicalCardId(entry.cardId), cardName: card?.name ?? String(entry.cardName), deckId: card?.deck_id ?? String(entry.deckId), image: card?.image ?? '/card-back.svg', date: entry.date, lens: String(entry.lens), note: entry.note };
  });
  if (!Array.isArray(data.library.favorites) || data.library.favorites.length > 500 || !isObject(data.library.steps)) return fail();
  const library = emptyLibrary();
  library.favorites = [...new Set(data.library.favorites.map(id => {
    if (!validId(id)) return fail();
    return canonicalCardId(id);
  }))];
  for (const [id, step] of Object.entries(data.library.steps)) {
    if (!journey.steps.some(item => item.id === id) || !isObject(step) || typeof step.note !== 'string' || step.note.length > JOURNEY_NOTE_LIMIT || !(step.completedAt === null || validDate(step.completedAt))) return fail();
    library.steps[id] = { note: step.note, completedAt: step.completedAt };
  }
  return { app: 'oraculo-luz-rey', version: 1, exportedAt: data.exportedAt, entries, library };
}

export function previewJournalRestore(incoming: JournalBackup, current = getHistory(), personal = getPersonalLibrary()): RestorePreview {
  const key = (entry: HistoryEntry) => `${canonicalCardId(entry.cardId)}:${Date.parse(entry.date)}`;
  const entries = current.map(entry => ({ ...entry }));
  const byKey = new Map(entries.map(entry => [key(entry), entry]));
  let added = 0; let keptNotes = 0; let omitted = 0;
  for (const entry of [...incoming.entries].sort((a, b) => Date.parse(b.date) - Date.parse(a.date))) {
    const existing = byKey.get(key(entry));
    if (existing) {
      if (!existing.note) existing.note = entry.note;
      else if (entry.note && existing.note !== entry.note) keptNotes++;
    } else if (entries.length < HISTORY_LIMIT) {
      const copy = { ...entry }; entries.push(copy); byKey.set(key(copy), copy); added++;
    } else omitted++;
  }
  const library: PersonalLibrary = { favorites: [...new Set([...personal.favorites, ...incoming.library.favorites])], steps: { ...personal.steps } };
  for (const [id, step] of Object.entries(incoming.library.steps)) {
    const existing = personal.steps[id];
    if (existing?.note && step.note && existing.note !== step.note) keptNotes++;
    library.steps[id] = { note: existing?.note || step.note, completedAt: existing?.completedAt ?? step.completedAt };
  }
  return { entries: entries.sort((a, b) => Date.parse(b.date) - Date.parse(a.date)), library, added, keptNotes, omitted };
}

export function restoreJournalBackup(incoming: JournalBackup): { persistent: boolean; preview: RestorePreview } {
  // Recompute at the moment of import so edits in another tab are retained.
  const preview = previewJournalRestore(incoming);
  const historySaved = writeStored(HISTORY_KEY, preview.entries);
  const librarySaved = writeStored(PERSONAL_KEY, preview.library);
  return { persistent: historySaved && librarySaved, preview };
}
