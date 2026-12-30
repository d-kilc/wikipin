import { expect, it } from 'vitest';
import { colorOf, emojiFor } from './mood.ts';

it('goes from red over yellow to green', () => {
  expect(colorOf(0)).toBe('rgb(255 107 107)');
  expect(colorOf(0.25)).toBe('rgb(255 159 85)');
  expect(colorOf(0.5)).toBe('rgb(255 210 63)');
  expect(colorOf(0.75)).toBe('rgb(174 212 102)');
  expect(colorOf(1)).toBe('rgb(93 214 140)');
});

it.each([
  [0, '💀'],
  [149, '💀'],
  [150, '😂'],
  [399, '😂'],
  [400, '👍'],
  [699, '👍'],
  [700, '😲'],
  [899, '😲'],
  [900, '🌟'],
  [1000, '🌟'],
])('%i points are worth a %s', (points, emoji) => {
  expect(emojiFor(points)).toBe(emoji);
});
