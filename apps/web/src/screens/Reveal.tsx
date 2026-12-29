import { currentRound, type GameEvent, latestResult, type Revealed } from '@wikiplace/core';
import type { RefObject } from 'react';
import { formatDistance, formatPoints, pointsWord, startSentence } from '../format.ts';
import { Actions } from './Actions.tsx';

interface Props {
  game: Revealed;
  send: (event: GameEvent) => void;
  heading: RefObject<HTMLHeadingElement | null>;
}

/** How far off the pin was, and what the place is. */
export function Reveal({ game, send, heading }: Props) {
  const { place, distanceKm, points } = latestResult(game);
  const { km, miles } = formatDistance(distanceKm);

  return (
    <div className="panel">
      <div className="result">
        <h1 ref={heading} tabIndex={-1}>
          <strong>{km}</strong> <span>{miles} away</span>
        </h1>
        <p>
          <strong>{formatPoints(points)}</strong> <span>{pointsWord(points)}</span>
        </p>
      </div>

      <section className="answer">
        <h2>{place.title}</h2>
        <p>
          {startSentence(place.description)}{' '}
          <a href={place.wikipediaUrl} target="_blank" rel="noreferrer">
            Read the article
          </a>
        </p>
        <details>
          <summary>All six clues</summary>
          <ol className="clues">
            {[...place.startingClues, ...place.extraClues].map((clue) => (
              <li key={clue}>{clue}</li>
            ))}
          </ol>
        </details>
      </section>

      <Actions>
        <button className="button main-button" type="button" onClick={() => send({ type: 'next' })}>
          {currentRound(game).isLast ? 'See your total' : 'Next round'}
        </button>
      </Actions>
    </div>
  );
}
