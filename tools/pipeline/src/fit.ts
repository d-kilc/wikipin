import { RULES } from '@wikipin/core';
import type { Areas } from './areas.ts';
import type { Candidate } from './candidates.ts';

/** A larger place can't be one point on the map. */
const LARGEST_RADIUS_KM = 100;
/** On an ordinary day, this many people read about it. Nobody enjoys places that no one knows. */
const LEAST_READERS = 50;
/** What happened later still hurts people, so it is no game. */
const LATEST_YEAR = 1990;

/** What must not become a game, however long ago it was. */
const CRUEL =
  /\b(massacre|genocid|holocaust|atrocit|murder|terroris|war crime|suicide|lynching|ethnic cleansing|concentration camp|extermination|internment|slave|persecution|pogrom|torture|rape|child abuse|school shooting|execution|famine|islamic state)/i;

/** Accidents that people caused, and not nature. Those who lost someone may still be alive. */
const ACCIDENT =
  /\baccidents?\b|\b(industrial|chemical|nuclear|health|man-made|environmental|engineering|mining|aviation|railway|maritime|stadium|transport|space) disaster/i;

/** Already played by everyone: they are in the practice puzzles or in the public brief. */
const PRACTICE = new Set([
  'Q43332', // Pompeii
  'Q47672', // Terracotta Army
  'Q192493', // Robben Island
  'Q164815', // Woodstock
  'Q161227', // Yalta Conference
  'Q676203', // Machu Picchu
  'Q486', // Chernobyl disaster
  'Q9427', // Timbuktu
  'Q14665', // Emu War
  'Q125953', // Tunguska event
]);

/** Whether a place can be a round. */
export function isFit(place: Candidate, areas: Areas): boolean {
  if (PRACTICE.has(place.id) || place.title in areas.countries) return false;
  if (place.views < LEAST_READERS) return false;
  const words = [place.title, place.description, ...place.categories].join('\n');
  if (CRUEL.test(words) || ACCIDENT.test(words)) return false;

  const isEvent = place.kinds.includes('event') || place.kinds.includes('battle');
  if (isEvent && (place.year === null || place.year > LATEST_YEAR)) return false;
  // An island without a known size could be as large as Madagascar.
  if (place.kinds.includes('island') && place.areaKm2 === null) return false;
  return radiusKm(place) <= LARGEST_RADIUS_KM;
}

/** How far from the middle of a place a pin may be and still count as exact. */
export const toleranceKm = (place: Candidate): number =>
  Math.max(RULES.defaultToleranceKm, Math.round(radiusKm(place)));

/** As if every place were round. */
const radiusKm = ({ areaKm2 }: Candidate) => Math.sqrt((areaKm2 ?? 0) / Math.PI);
