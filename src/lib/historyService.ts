import type { OracleCard } from '../data/oracles';
import { localDateKey, readStorage, writeStored } from './storage';
import { canonicalCardId } from './cardPaths';

export interface HistoryEntry {
  cardId: string;
  cardName: string;
  image: string;
  date: string;
  deckId: string;
  lens: string;
  note?: string;
}

export const HISTORY_KEY = 'oracle_shadow_journal';
export const HISTORY_LIMIT = 365;
export const NOTE_LIMIT = 1000;

// Accept old records without notes. A damaged record must not hide the rest.
export function parseHistory(serialized: string | null): HistoryEntry[] {
  try {
    const value: unknown = JSON.parse(serialized ?? '[]');
    if (!Array.isArray(value)) return [];
    return value.filter((entry): entry is HistoryEntry => entry &&
      typeof entry.cardId === 'string' && typeof entry.cardName === 'string' &&
      typeof entry.image === 'string' && typeof entry.deckId === 'string' &&
      typeof entry.date === 'string' && Number.isFinite(Date.parse(entry.date)) &&
      typeof entry.lens === 'string')
      .map(entry => ({ ...entry, note: typeof entry.note === 'string' ? entry.note.slice(0, NOTE_LIMIT) : '' }))
      .slice(0, HISTORY_LIMIT);
  } catch { return []; }
}

export function getHistory(): HistoryEntry[] {
  return parseHistory(readStorage(HISTORY_KEY));
}

export function saveToHistory(card: OracleCard, lens: string): void {
  const history = getHistory();
  const existing = history.find(entry => canonicalCardId(entry.cardId) === canonicalCardId(card.id) && localDateKey(new Date(entry.date)) === localDateKey());
  const entry: HistoryEntry = {
    cardId: card.id, cardName: card.name, image: card.image,
    date: existing?.date ?? new Date().toISOString(),
    deckId: card.deck_id || 'unknown', lens, note: existing?.note ?? '',
  };
  writeStored(HISTORY_KEY, [entry, ...history.filter(item => item !== existing)].slice(0, HISTORY_LIMIT));
}

export function updateHistoryNote(cardId: string, date: string, note: string): 'saved' | 'session' | 'missing' {
  const history = getHistory();
  const entry = history.find(item => item.cardId === cardId && item.date === date);
  if (!entry) return 'missing';
  entry.note = note.slice(0, NOTE_LIMIT);
  return writeStored(HISTORY_KEY, history) ? 'saved' : 'session';
}

export function historyAsText(entries: HistoryEntry[], language: 'es' | 'en'): string {
  const es = language === 'es';
  const lenses: Record<string, string> = es ? { past: 'Pasado', present: 'Presente', future: 'Futuro' } : { past: 'Past', present: 'Present', future: 'Future' };
  return `${es ? 'Mi diario — Oráculo de Luz Rey' : 'My journal — Oráculo de Luz Rey'}\n\n` + entries.map(entry => [
    `${new Date(entry.date).toLocaleDateString(es ? 'es-ES' : 'en-GB')} · ${entry.cardName}`,
    lenses[entry.lens] ?? entry.lens,
    entry.note || (es ? 'Sin notas.' : 'No notes.'),
  ].join('\n')).join('\n\n──────────\n\n');
}
