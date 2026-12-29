import type { LatLon } from '@wikiplace/core';

const KM_PER_MILE = 1.609344;

const whole = new Intl.NumberFormat('en', { maximumFractionDigits: 0 });
const oneDecimal = new Intl.NumberFormat('en', { maximumFractionDigits: 1 });
// A date without a time counts as midnight in UTC. Any other zone could show the day before.
const monthAndDay = new Intl.DateTimeFormat('en', {
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
});

/** Short distances get a decimal, because there it still means something. */
const formatLength = (length: number) => (length < 10 ? oneDecimal : whole).format(length);

export function formatDistance(distanceKm: number) {
  const miles = formatLength(distanceKm / KM_PER_MILE);
  return {
    km: `${formatLength(distanceKm)} km`,
    miles: `${miles} ${miles === '1' ? 'mile' : 'miles'}`,
  };
}

export const formatPoints = (points: number) => whole.format(points);

/** On its own, because the number next to it is shown much bigger. */
export const pointsWord = (points: number) => (points === 1 ? 'point' : 'points');

/** A position in words, for people who can't see the map. */
export function formatPlace({ lat, lon }: LatLon): string {
  const north = `${Math.abs(lat).toFixed(1)}° ${lat < 0 ? 'south' : 'north'}`;
  const east = `${Math.abs(lon).toFixed(1)}° ${lon < 0 ? 'west' : 'east'}`;
  return `${north}, ${east}`;
}

/** Wikidata's descriptions start with a small letter and have no full stop. */
export const startSentence = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;

/** "2026-12-29" becomes "December 29". */
export const formatDay = (day: string) => monthAndDay.format(Date.parse(day));

/** How long it still takes, to the minute. The last one counts as whole, so it is never zero. */
export function formatWait(ms: number): string {
  const total = Math.max(1, Math.ceil(ms / 60_000));
  const [hours, minutes] = [Math.floor(total / 60), total % 60];

  return [count(hours, 'hour'), count(minutes, 'minute')].filter(Boolean).join(' ');
}

const count = (n: number, unit: string) => n > 0 && `${n} ${unit}${n === 1 ? '' : 's'}`;
