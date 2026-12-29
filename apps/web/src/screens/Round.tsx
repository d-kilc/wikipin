import { type GameEvent, type Guessing, roundWorth, visibleClues } from '@wikiplace/core';
import { useEffect, useRef, useState } from 'react';
import { formatPoints } from '../format.ts';
import { Actions } from './Actions.tsx';
import { type Step, Tutorial } from './Tutorial.tsx';

interface Props {
  game: Guessing;
  send: (event: GameEvent) => void;
  /** Whether the player needs the tutorial. */
  isFirstRound: boolean;
  /** Takes the keyboard to the map. */
  goToMap: () => void;
}

/** The clues and the two things a player can do with them. */
export function Round({ game, send, isFirstRound, goToMap }: Props) {
  const { now, afterNextClue } = roundWorth(game);
  const [hasRead, setRead] = useState(false);
  const step = isFirstRound ? stepOf(game, hasRead) : null;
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

      {step && <Tutorial step={step} worth={now} />}

      <Actions>
        {afterNextClue === null ? (
          <p className="no-hints-left">No more hints. The round is worth {formatPoints(now)}.</p>
        ) : (
          <button
            className="button"
            type="button"
            disabled={step === 1}
            onClick={() => send({ type: 'buyClue' })}
          >
            <b>Another Hint</b>
            <small>−{formatPoints(now - afterNextClue)} possible points</small>
          </button>
        )}
        {step === 1 ? (
          <button
            className="button main-button"
            type="button"
            onClick={() => {
              setRead(true);
              goToMap();
            }}
          >
            Next
          </button>
        ) : (
          <button
            className="button main-button"
            type="button"
            disabled={!game.pin}
            onClick={() => send({ type: 'confirm' })}
          >
            {game.pin ? 'Confirm pin' : 'Place your pin on the map'}
          </button>
        )}
      </Actions>
    </div>
  );
}

/** Someone who goes straight to the map has understood the first two steps. */
function stepOf(game: Guessing, hasRead: boolean): Step {
  if (game.pin) return 3;
  return hasRead ? 2 : 1;
}
