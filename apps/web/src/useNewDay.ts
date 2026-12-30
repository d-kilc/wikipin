import { dayOf } from '@wikiplace/core';
import { useEffect } from 'react';

/** Whoever comes back on another day to a game that they never started gets the new one instead. */
export function useNewDay(day: string | null, isUntouched: boolean) {
  useEffect(() => {
    if (!day || !isUntouched) return;
    const check = () => {
      if (dayOf(new Date()) !== day) location.reload();
    };

    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, [day, isUntouched]);
}
