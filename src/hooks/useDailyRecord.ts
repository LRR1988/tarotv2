import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { isSameDay, readStorage, subscribeStorage, untilMidnight } from '../lib/storage';

export function useDailyRecord<T extends { timestamp: number }>(key: string, validate: (value: unknown) => value is T) {
  const raw = useSyncExternalStore(subscribeStorage, () => readStorage(key), () => null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const timer = window.setInterval(refresh, 1000);
    window.addEventListener('focus', refresh);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh); };
  }, []);
  const record = useMemo(() => {
    try { const value: unknown = JSON.parse(raw ?? 'null'); return validate(value) ? value : null; }
    catch { return null; }
  }, [raw, validate]);
  const current = record && isSameDay(record.timestamp, now) ? record : null;
  return { current, timeLeft: current ? untilMidnight(now) : null };
}
