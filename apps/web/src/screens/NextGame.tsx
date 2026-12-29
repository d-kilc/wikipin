import { dayOf, endOfDay } from '@wikiplace/core';
import { useEffect, useState } from 'react';
import { formatWait } from '../format.ts';

const MINUTE_MS = 60_000;

/** How long it takes until the next game, and the way to it once it is there. */
export function NextGame({ day }: { day: string }) {
  const now = useNow();

  if (dayOf(now) !== day) {
    return (
      <a className="button" href="/">
        Play today’s game
      </a>
    );
  }
  return (
    <p className="aside">Next game in {formatWait(endOfDay(now).getTime() - now.getTime())}</p>
  );
}

/** The time, to the minute. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const update = () => setNow(new Date());
    const timer = setTimeout(update, MINUTE_MS - (now.getTime() % MINUTE_MS));
    // Timers stand still while a phone is asleep.
    document.addEventListener('visibilitychange', update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [now]);

  return now;
}
