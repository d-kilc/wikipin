import { type GameEvent, type Guessing, roundWorth, visibleClues } from '@wikiplace/core';
import { useEffect, useRef } from 'react';
import { formatPoints } from '../format.ts';
import { Actions } from './Actions.tsx';

interface Props {
  game: Guessing;
  send: (event: GameEvent) => void;
}

/** The clues and the two things a player can do with them. */
export function Round({ game, send }: Props) {
  const { now, afterNextClue } = roundWorth(game);
  const clues = useRef<HTMLOListElement>(null);
  const seen = useRef(game.extraClues);

  // On a small screen, a new clue would be hidden behind the buttons.
  useEffect(() => {
    if (game.extraClues > seen.current) clues.current?.lastElementChild?.scrollIntoView();
    seen.current = game.extraClues;
  }, [game.extraClues]);

  return (
    <div className="panel">
      <section aria-label="Clues">
        {/* New clues are read out when they appear, and the first ones after the heading. */}
        <ol className="clues" id="clues" aria-live="polite" ref={clues}>
          {visibleClues(game).map((clue) => (
            <li key={clue}>{clue}</li>
          ))}
        </ol>
      </section>

      <Actions>
        {afterNextClue === null ? (
          <p className="no-clues-left">No more clues. The round is worth {formatPoints(now)}.</p>
        ) : (
          <button className="button" type="button" onClick={() => send({ type: 'buyClue' })}>
            Show another clue
            <small>
              The round is then worth {formatPoints(afterNextClue)}, not {formatPoints(now)}
            </small>
          </button>
        )}
        <button
          className="button main-button"
          type="button"
          disabled={!game.pin}
          onClick={() => send({ type: 'confirm' })}
        >
          {game.pin ? 'Confirm pin' : 'Place your pin on the map'}
        </button>
      </Actions>
    </div>
  );
}
