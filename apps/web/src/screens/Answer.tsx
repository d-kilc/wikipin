import { type RoundResult, RULES } from '@wikiplace/core';
import { type RefCallback, useId } from 'react';
import { formatDistance, formatPoints, pointsWord } from '../format.ts';
import { colorOf } from '../mood.ts';
import { AboutPlace } from './AboutPlace.tsx';

interface Props {
  ref: RefCallback<HTMLDialogElement>;
  answer: RoundResult;
  onClose: () => void;
}

/**
 * How one round went, as a pop-up on the map. The map puts it next to its place. Without a map it
 * stays in the middle, so that nobody loses the way to the articles.
 */
export function Answer({ ref, answer: { place, distanceKm, points }, onClose }: Props) {
  const title = useId();

  return (
    <dialog
      className="popup"
      ref={ref}
      open
      tabIndex={-1}
      aria-labelledby={title}
      onKeyDown={({ key }) => key === 'Escape' && onClose()}
    >
      <div>
        <h2 id={title}>{place.title}</h2>
        <p className="how-far">
          {formatDistance(distanceKm).km} away{' '}
          <b style={{ color: colorOf(points / RULES.maxRoundPoints) }}>
            {formatPoints(points)} {pointsWord(points)}
          </b>
        </p>
        <AboutPlace place={place} />
      </div>
      <button className="popup-close" type="button" aria-label="Close" onClick={onClose}>
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M1 1l10 10M11 1L1 11" />
        </svg>
      </button>
    </dialog>
  );
}
