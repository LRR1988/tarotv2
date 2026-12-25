import { useCallback } from 'react';
import type { OracleDeck } from '../data/oracles';
import { saveToHistory } from '../lib/historyService';
import { isSameDay, readStored, writeStored } from '../lib/storage';
import { useDailyRecord } from './useDailyRecord';
import { canonicalCardId } from '../lib/cardPaths';
import { measure } from '../lib/measurement';

const DRAW_KEY = 'daily_draw_data';
interface DrawData { cardId: string; deckId: string; timestamp: number; lens: 'past' | 'present' | 'future' }
function isDraw(value: unknown): value is DrawData {
  if (!value || typeof value !== 'object') return false;
  const draw = value as DrawData;
  return typeof draw.cardId === 'string' && typeof draw.deckId === 'string' && Number.isFinite(draw.timestamp) && ['past', 'present', 'future'].includes(draw.lens);
}

export function useDailyDraw(decks: OracleDeck[]) {
  const { current, timeLeft } = useDailyRecord(DRAW_KEY, isDraw);
  const deck = decks.find(item => item.id === current?.deckId);
  const card = deck?.cards.find(item => item.id === canonicalCardId(current?.cardId ?? ''));
  const drawCard = useCallback((deckId: string): boolean => {
    const previous = readStored<DrawData | null>(DRAW_KEY, null, isDraw);
    const previousCardExists = previous && decks.some(deck => deck.id === previous.deckId && deck.cards.some(card => card.id === canonicalCardId(previous.cardId)));
    if (previousCardExists && isSameDay(previous.timestamp, Date.now())) return false;
    const selectedDeck = decks.find(item => item.id === deckId);
    if (!selectedDeck?.cards.length) return false;
    const selected = selectedDeck.cards[Math.floor(Math.random() * selectedDeck.cards.length)];
    const random = Math.random();
    const lens = random < 0.5 ? 'present' : random < 0.75 ? 'past' : 'future';
    writeStored(DRAW_KEY, { cardId: selected.id, deckId, lens, timestamp: Date.now() });
    saveToHistory({ ...selected, deck_id: deckId }, lens);
    measure('daily_draw');
    return true;
  }, [decks]);
  return {
    currentCard: card ? { ...card, deck_id: deck?.id } : null,
    currentLens: current?.lens ?? null,
    drawnDeckId: current?.deckId ?? null,
    timeLeft, drawCard, isInitializing: false,
  };
}
