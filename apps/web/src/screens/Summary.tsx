import { type GameEvent, RULES, results, type StartedGame, totalPoints } from '@wikiplace/core';
import type { RefObject } from 'react';
import type { ChosenGame } from '../chooseGame.ts';
import { formatDistance, formatPoints, pointsWord } from '../format.ts';
import { colorOf } from '../mood.ts';
import { shareText } from '../share.ts';
import { AboutPlace } from './AboutPlace.tsx';
import { Actions } from './Actions.tsx';
import { NextGame } from './NextGame.tsx';
import { ShareButton } from './ShareButton.tsx';

interface Props {
  game: StartedGame;
  send: (event: GameEvent) => void;
  heading: RefObject<HTMLHeadingElement | null>;
  chosen: ChosenGame;
}

/** The total, the five places to read more about, and the results to share. */
export function Summary({ game, send, heading, chosen }: Props) {
  const total = totalPoints(game);
  const most = RULES.roundsPerDay * RULES.maxRoundPoints;
  const link = new URL(chosen.link, location.href).href;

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

      <ol className="rounds">
        {results(game).map(({ place, distanceKm, points }) => (
          <li key={place.id}>
            {/* The shared name keeps only one of them open. */}
            <details name="rounds" onToggle={(event) => keepInSight(event.currentTarget)}>
              <summary>
                <strong>{place.title}</strong> <span>{formatDistance(distanceKm).km}</span>{' '}
                <b>
                  {formatPoints(points)}
                  <span className="visually-hidden"> {pointsWord(points)}</span>
                </b>
              </summary>
              <AboutPlace place={place} />
            </details>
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

/** On a small screen, what just opened could be hidden behind the buttons. */
function keepInSight(details: HTMLDetailsElement) {
  if (details.open) details.scrollIntoView({ block: 'nearest' });
}
