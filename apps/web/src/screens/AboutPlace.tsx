import type { Place } from '@wikiplace/core';
import { startSentence } from '../format.ts';

/** What a place is, in one line, and where to read more about it. */
export function AboutPlace({ place }: { place: Place }) {
  return (
    <p className="about">
      {startSentence(place.description)}{' '}
      <a href={place.wikipediaUrl} target="_blank" rel="noreferrer">
        Read more on Wikipedia
      </a>
    </p>
  );
}
