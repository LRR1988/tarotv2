import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { localDateKey, untilMidnight } from '../lib/storage';

/** Clear transient reading UI when a new local day starts, including sleeping tabs. */
export function DailyBoundary({ children }: { children: ReactNode }) {
  const [day, setDay] = useState(localDateKey);
  useEffect(() => {
    let timer: number;
    const refresh = () => {
      setDay(localDateKey());
      window.clearTimeout(timer);
      timer = window.setTimeout(refresh, untilMidnight(Date.now()) + 50);
    };
    refresh();
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  return <Fragment key={day}>{children}</Fragment>;
}
