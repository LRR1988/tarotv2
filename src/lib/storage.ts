const memory = new Map<string, string>();
const CHANGE_EVENT = 'oracle-storage-change';

export function readStorage(key: string): string | null {
  if (memory.has(key)) return memory.get(key) ?? null;
  try { return window.localStorage.getItem(key); }
  catch { return memory.get(key) ?? null; }
}

export function readStored<T>(key: string, fallback: T, validate?: (value: unknown) => value is T): T {
  try {
    const value: unknown = JSON.parse(readStorage(key) ?? 'null');
    return value !== null && (!validate || validate(value)) ? value as T : fallback;
  } catch { return fallback; }
}

export function writeStored(key: string, value: unknown): boolean {
  return writeStorage(key, JSON.stringify(value));
}

export function writeStorage(key: string, serialized: string): boolean {
  let persisted = true;
  try { window.localStorage.setItem(key, serialized); memory.delete(key); }
  catch { memory.set(key, serialized); persisted = false; }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(CHANGE_EVENT));
  return persisted;
}

export function subscribeStorage(listener: () => void): () => void {
  window.addEventListener('storage', listener);
  window.addEventListener(CHANGE_EVENT, listener);
  return () => {
    window.removeEventListener('storage', listener);
    window.removeEventListener(CHANGE_EVENT, listener);
  };
}

export function localDateKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function isSameDay(timestamp: number, now: number): boolean {
  return Number.isFinite(timestamp) && localDateKey(new Date(timestamp)) === localDateKey(new Date(now));
}

export function untilMidnight(now: number): number {
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return midnight.getTime() - now;
}
