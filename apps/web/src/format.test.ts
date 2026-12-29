import { describe, expect, it, vi } from 'vitest';
import {
  formatDay,
  formatDistance,
  formatPlace,
  formatPoints,
  formatWait,
  pointsWord,
  startSentence,
} from './format.ts';

describe('formatDistance', () => {
  it.each([
    [0, '0 km', '0 miles'],
    [3.42, '3.4 km', '2.1 miles'],
    [9.96, '10 km', '6.2 miles'],
    [852.6, '853 km', '530 miles'],
    [1776.4, '1,776 km', '1,104 miles'],
  ])('gives %f km in both units', (distance, km, miles) => {
    expect(formatDistance(distance)).toEqual({ km, miles });
  });

  it('says "mile" for exactly one', () => {
    expect(formatDistance(1.609344).miles).toBe('1 mile');
  });
});

describe('formatPlace', () => {
  it.each([
    [{ lat: 41.9, lon: 12.49 }, '41.9° north, 12.5° east'],
    [{ lat: -26.68, lon: -70 }, '26.7° south, 70.0° west'],
    [{ lat: 0, lon: 0 }, '0.0° north, 0.0° east'],
  ])('names a position in words', (place, words) => {
    expect(formatPlace(place)).toBe(words);
  });
});

it('puts a comma in thousands', () => {
  expect(formatPoints(3252)).toBe('3,252');
});

it('says "point" for exactly one', () => {
  expect([0, 1, 2].map(pointsWord)).toEqual(['points', 'point', 'points']);
});

it('makes a sentence of a description', () => {
  expect(startSentence('ancient city near modern Naples')).toBe('Ancient city near modern Naples.');
});

it.each(['Pacific/Kiritimati', 'Pacific/Pago_Pago'])('names a date the same way in %s', (zone) => {
  vi.stubEnv('TZ', zone);
  expect(formatDay('2027-01-01')).toBe('January 1');
  vi.unstubAllEnvs();
});

it.each([
  ['12 hours', 12 * 60],
  ['3 hours 12 minutes', 3 * 60 + 12],
  ['1 hour 1 minute', 61],
  ['59 minutes', 59],
  ['12 minutes', 11.5],
  ['1 minute', 0.01],
])('says that it takes %s', (words, minutes) => {
  expect(formatWait(minutes * 60_000)).toBe(words);
});
