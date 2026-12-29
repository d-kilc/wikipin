import { type Game, reduce, restore } from '@wikiplace/core';
import { useEffect, useReducer } from 'react';
import { loadPuzzle } from './loadPuzzle.ts';
import { readSave, writeSave } from './storage.ts';

/** Loads a puzzle, carries on where the player left off, and saves every change. */
export function useGame(puzzleName: string) {
  const [game, send] = useReducer(reduce, { phase: 'loading' } satisfies Game);

  useEffect(() => {
    if (game.phase !== 'loading') return;
    const cancel = new AbortController();

    loadPuzzle(puzzleName, cancel.signal).then(
      (puzzle) => send({ type: 'loaded', game: restore(puzzle, readSave(puzzleName)) }),
      () => {
        if (!cancel.signal.aborted) send({ type: 'failed' });
      },
    );
    return () => cancel.abort();
  }, [game.phase, puzzleName]);

  useEffect(() => {
    if (game.phase !== 'loading' && game.phase !== 'error') writeSave(puzzleName, game);
  }, [game, puzzleName]);

  return [game, send] as const;
}
