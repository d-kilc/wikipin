import type { LatLon } from '@wikiplace/core';

const KM_PER_MILE = 1.609344;

const whole = new Intl.NumberFormat('en', { maximumFractionDigits: 0 });
const oneDecimal = new Intl.NumberFormat('en', { maximumFractionDigits: 1 });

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
