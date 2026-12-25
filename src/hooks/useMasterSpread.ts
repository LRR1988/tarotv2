import { useCallback, useMemo } from 'react';
import type { OracleCard, OracleDeck } from '../data/oracles';
import { isSameDay, readStored, writeStored } from '../lib/storage';
import { useDailyRecord } from './useDailyRecord';

const SPREAD_KEY = 'master_spread_data';
export type SpreadId = 'formula' | 'celta' | 'roles';
interface MasterSpreadData {
  spreadId: SpreadId; cards: OracleCard[]; query: string;
  interpretation: string | null; timestamp: number;
}
function isSpread(value: unknown): value is MasterSpreadData {
  if (!value || typeof value !== 'object') return false;
  const data = value as MasterSpreadData;
  return ['formula', 'celta', 'roles'].includes(data.spreadId) && Number.isFinite(data.timestamp) &&
    typeof data.query === 'string' && (data.interpretation === null || typeof data.interpretation === 'string') &&
    Array.isArray(data.cards) && data.cards.length === ({ formula: 1, celta: 10, roles: 4 }[data.spreadId]) &&
    data.cards.every(card => card && typeof card.id === 'string' && typeof card.name === 'string');
}

export function useMasterSpread(decks: OracleDeck[]) {
  const { current, timeLeft } = useDailyRecord(SPREAD_KEY, isSpread);
  // A saved draw retains its selection and date, but displays the reviewed copy.
  const savedSpread = useMemo(() => {
    if (!current) return null;
    const catalog = new Map(decks.flatMap(deck => deck.cards).map(card => [card.id, card]));
    return { ...current, cards: current.cards.map(card => catalog.get(card.id) ?? card) };
  }, [current, decks]);
  const saveSpread = useCallback((data: Omit<MasterSpreadData, 'timestamp'>): void => {
    const existing = readStored<MasterSpreadData | null>(SPREAD_KEY, null, isSpread);
    const previous = existing && isSameDay(existing.timestamp, Date.now()) ? existing : null;
    if (previous && (previous.spreadId !== data.spreadId || previous.cards.map(c => c.id).join() !== data.cards.map(c => c.id).join())) return;
    const next = { ...data, timestamp: previous?.timestamp ?? Date.now() };
    if (isSpread(next)) writeStored(SPREAD_KEY, next);
  }, []);
  return { savedSpread, timeLeft, saveSpread, isInitializing: false, hasDrawnToday: current !== null };
}
