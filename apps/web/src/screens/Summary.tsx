import { type GameEvent, RULES, results, type StartedGame, totalPoints } from '@wikiplace/core';
import type { RefObject } from 'react';
import { formatDistance, formatPoints, pointsWord } from '../format.ts';
import { Actions } from './Actions.tsx';

interface Props {
  game: StartedGame;
  send: (event: GameEvent) => void;
  heading: RefObject<HTMLHeadingElement | null>;
  linkToNext: string;
}

/** The total and the five rounds it comes from. */
export function Summary({ game, send, heading, linkToNext }: Props) {
  return (
    <div className="panel">
      <div className="total">
        <h1 ref={heading} tabIndex={-1} aria-describedby="total">
          Thanks for Playing!
        </h1>
        <p id="total">
          <strong>{formatPoints(totalPoints(game))}</strong>{' '}
          <span>of {formatPoints(RULES.roundsPerDay * RULES.maxRoundPoints)} points</span>
        </p>
      </div>

      <ol className="rounds">
        {results(game).map(({ place, distanceKm, points }) => (
          <li key={place.id}>
            <strong>{place.title}</strong> <span>{formatDistance(distanceKm).km}</span>{' '}
            <b>
              {formatPoints(points)}
              <span className="visually-hidden"> {pointsWord(points)}</span>
            </b>
          </li>
        ))}
      </ol>

      <Actions>
        <button className="button" type="button" onClick={() => send({ type: 'playAgain' })}>
          Play again
        </button>
        <a className="button main-button" href={linkToNext}>
          Next practice puzzle
        </a>
      </Actions>
    </div>
  );
}
