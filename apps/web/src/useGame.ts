import { type Game, isStarted, reduce, restore } from '@wikiplace/core';
import { useEffect, useEffectEvent, useReducer } from 'react';
import type { ChosenGame } from './chooseGame.ts';
import { loadPuzzle } from './loadPuzzle.ts';
import { readSave, writeSave } from './storage.ts';

/** Loads a puzzle, carries on where the player left off, and saves every change. */
export function useGame({ puzzle: puzzleName, saveName }: ChosenGame) {
  const [game, send] = useReducer(reduce, { phase: 'loading' } satisfies Game);

  useEffect(() => {
    if (game.phase !== 'loading') return;
    const cancel = new AbortController();

    loadPuzzle(puzzleName, cancel.signal).then(
      (puzzle) => send({ type: 'loaded', game: restore(puzzle, readSave(saveName)) }),
      () => {
        if (!cancel.signal.aborted) send({ type: 'failed' });
      },
    );
    return () => cancel.abort();
  }, [game.phase, puzzleName, saveName]);

  useEffect(() => {
    if (isStarted(game)) writeSave(saveName, game);
  }, [game, saveName]);

  const catchUp = useEffectEvent(() => {
    if (!isStarted(game)) return;
    send({ type: 'playedElsewhere', game: restore(game.puzzle, readSave(saveName)) });
  });

  useEffect(() => {
    // The browser says when another tab saves something, but not to a tab that it has put to sleep.
    window.addEventListener('storage', catchUp);
    document.addEventListener('visibilitychange', catchUp);
    return () => {
      window.removeEventListener('storage', catchUp);
      document.removeEventListener('visibilitychange', catchUp);
    };
  }, []);

  return [game, send] as const;
}
