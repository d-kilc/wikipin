import { type GameEvent, type Guessing, roundWorth, visibleClues } from '@wikiplace/core';
import { useEffect, useRef, useState } from 'react';
import { formatPoints } from '../format.ts';
import { Actions } from './Actions.tsx';
import { Tutorial } from './Tutorial.tsx';

interface Props {
  game: Guessing;
  send: (event: GameEvent) => void;
  /** Whether the player needs the tutorial. */
  isFirstRound: boolean;
  /** Whether the map shows names. */
  hasLabels: boolean;
  /** Takes the keyboard to the map. */
  goToMap: () => void;
}

/** The clues and the two things a player can do with them. */
export function Round({ game, send, isFirstRound, hasLabels, goToMap }: Props) {
  const { now, afterNextClue } = roundWorth(game);
  // Only a new player starts with the first step. A pin on the map always leads to the last one.
  const [hasRead, setRead] = useState(!isFirstRound);
  const step = game.pin ? 3 : hasRead ? 2 : 1;
  const clues = useRef<HTMLOListElement>(null);
  const seen = useRef(game.extraClues);

  // On a small screen, a new clue would be hidden behind the buttons.
  useEffect(() => {
    if (game.extraClues > seen.current) clues.current?.lastElementChild?.scrollIntoView();
    seen.current = game.extraClues;
  }, [game.extraClues]);

  // One button for all steps, so the keyboard keeps its place when the words on it change.
  const mainButton = {
    1: { words: 'Next', press: () => setRead(true) },
    2: { words: 'Place your pin on the map', press: goToMap },
    3: { words: 'Confirm pin', press: () => send({ type: 'confirm', labels: hasLabels }) },
  }[step];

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

      {isFirstRound && <Tutorial step={step} worth={now} />}

      <Actions>
        {afterNextClue === null ? (
          <p className="aside">No more hints. The round is worth {formatPoints(now)}.</p>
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
        <button
          className={step === 2 ? 'button main-button waiting' : 'button main-button'}
          type="button"
          onClick={mainButton.press}
        >
          {mainButton.words}
        </button>
      </Actions>
    </div>
  );
}
