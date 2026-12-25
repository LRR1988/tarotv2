import { useMemo, useSyncExternalStore } from 'react';
import { journey } from '../data/journey';
import { canonicalCardId } from './cardPaths';
import { readStorage, subscribeStorage, writeStored } from './storage';

export const PERSONAL_KEY = 'oracle_personal_v1';
export const JOURNEY_NOTE_LIMIT = 2000;
export interface StepProgress { note: string; completedAt: string | null }
export interface PersonalLibrary { favorites: string[]; steps: Record<string, StepProgress> }
export const emptyLibrary = (): PersonalLibrary => ({ favorites: [], steps: {} });

export function parsePersonalLibrary(serialized: string | null): PersonalLibrary {
  try {
    const value = JSON.parse(serialized ?? '{}');
    if (!value || typeof value !== 'object') return emptyLibrary();
    const favorites = Array.isArray(value.favorites) ? [...new Set<string>(value.favorites.filter((id: unknown) => typeof id === 'string' && id.length < 100).map(canonicalCardId))].slice(0, 500) : [];
    const steps: PersonalLibrary['steps'] = {};
    for (const { id } of journey.steps) {
      const step = value.steps?.[id];
      if (step && typeof step.note === 'string') steps[id] = { note: step.note.slice(0, JOURNEY_NOTE_LIMIT), completedAt: typeof step.completedAt === 'string' && Number.isFinite(Date.parse(step.completedAt)) ? step.completedAt : null };
    }
    return { favorites, steps };
  } catch { return emptyLibrary(); }
}

export const getPersonalLibrary = (): PersonalLibrary => parsePersonalLibrary(readStorage(PERSONAL_KEY));
const snapshot = () => readStorage(PERSONAL_KEY);
const serverSnapshot = () => null;
export function usePersonalLibrary(): PersonalLibrary {
  const serialized = useSyncExternalStore(subscribeStorage, snapshot, serverSnapshot);
  return useMemo(() => parsePersonalLibrary(serialized), [serialized]);
}

export function toggleFavorite(cardId: string): boolean {
  const state = getPersonalLibrary();
  const id = canonicalCardId(cardId);
  state.favorites = state.favorites.includes(id) ? state.favorites.filter(item => item !== id) : [...state.favorites, id];
  return writeStored(PERSONAL_KEY, state);
}

export function updateJourneyStep(id: string, change: Partial<StepProgress>): boolean {
  if (!journey.steps.some(step => step.id === id)) return false;
  const state = getPersonalLibrary();
  state.steps[id] = { ...(state.steps[id] ?? { note: '', completedAt: null }), ...change };
  state.steps[id].note = state.steps[id].note.slice(0, JOURNEY_NOTE_LIMIT);
  return writeStored(PERSONAL_KEY, state);
}
