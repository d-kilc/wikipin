import { type GameEvent, RULES, results, type StartedGame, totalPoints } from '@wikiplace/core';
import { type RefObject, useEffect, useRef } from 'react';
import type { ChosenGame } from '../chooseGame.ts';
import { formatDistance, formatPoints, pointsWord } from '../format.ts';
import { colorOf, emojiFor } from '../mood.ts';
import { shareText } from '../share.ts';
import { Actions } from './Actions.tsx';
import { NextGame } from './NextGame.tsx';
import { ShareButton } from './ShareButton.tsx';

interface Props {
  game: StartedGame;
  send: (event: GameEvent) => void;
  heading: RefObject<HTMLHeadingElement | null>;
  chosen: ChosenGame;
  /** The answer that is open on the map, counted from 0. */
  open: number | null;
  onOpen: (index: number | null) => void;
}

/** The total, a way to each of the five answers on the map, and the results to share. */
export function Summary({ game, send, heading, chosen, open, onOpen }: Props) {
  const total = totalPoints(game);
  const most = RULES.roundsPerDay * RULES.maxRoundPoints;
  const link = new URL(chosen.link, location.href).href;
  const rounds = useWayBack(open);

  return (
    <div className="panel">
      <div className="total">
        <h1 ref={heading} tabIndex={-1} aria-describedby="total">
          Thanks for Playing!
        </h1>
        <p id="total">
          <strong style={{ color: colorOf(total / most) }}>{formatPoints(total)}</strong>{' '}
          <span aria-hidden="true">/ {formatPoints(most)}</span>
          <span className="visually-hidden">of {formatPoints(most)} points</span>
        </p>
      </div>

      <ol className="rounds" ref={rounds}>
        {results(game).map(({ place, distanceKm, points }, i) => (
          <li key={place.id}>
            <button
              type="button"
              aria-expanded={open === i}
              onClick={() => onOpen(open === i ? null : i)}
            >
              <i aria-hidden="true">{emojiFor(points)}</i> <strong>{place.title}</strong>{' '}
              <span>{formatDistance(distanceKm).km}</span>{' '}
              <b style={{ color: colorOf(points / RULES.maxRoundPoints) }}>
                {formatPoints(points)}
                <span className="visually-hidden"> {pointsWord(points)}</span>
              </b>
            </button>
          </li>
        ))}
      </ol>

      <Actions>
        {chosen.day === null ? (
          <div className="choices">
            <button className="button" type="button" onClick={() => send({ type: 'playAgain' })}>
              Play again
            </button>
            <a className="button" href={chosen.linkToNext}>
              Next puzzle
            </a>
          </div>
        ) : (
          <NextGame day={chosen.day} />
        )}
        <ShareButton text={shareText(game, chosen.title, link)} />
      </Actions>
    </div>
  );
}

/** A pop-up that closes takes the keyboard with it. This brings it back to that answer's button. */
function useWayBack(open: number | null) {
  const rounds = useRef<HTMLOListElement>(null);
  const shown = useRef(open);

  useEffect(() => {
    const closed = open === null ? shown.current : null;
    shown.current = open;
    if (closed === null || document.activeElement !== document.body) return;
    rounds.current?.querySelectorAll('button')[closed]?.focus({ preventScroll: true });
  }, [open]);

  return rounds;
}
