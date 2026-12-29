import type { StartedGame } from '@wikiplace/core';
import { useEffect, useState } from 'react';
import { hasPlayed, rememberPlayer } from './storage.ts';

/** Whether this is the first round that anyone has played in this browser. */
export function useFirstRound(game: StartedGame): boolean {
  const [isNewPlayer, setNewPlayer] = useState(() => !hasPlayed());
  const hasGuessed = game.guesses.length > 0;

  // Only a confirmed pin counts. Someone who leaves before that may still need the tutorial.
  useEffect(() => {
    if (!hasGuessed) return;
    rememberPlayer();
    setNewPlayer(false);
  }, [hasGuessed]);

  return isNewPlayer && !hasGuessed;
}
