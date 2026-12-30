import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { parsePuzzle } from '@wikipin/core';
import { describe, expect, it } from 'vitest';
import { chooseGame, PRACTICE_PUZZLES } from './chooseGame.ts';

const folder = new URL('../public/practice/', import.meta.url);
const files = readdirSync(folder).filter((name) => name.endsWith('.json'));
const read = (name: string) => parsePuzzle(JSON.parse(readFileSync(new URL(name, folder), 'utf8')));

describe('the practice puzzles', () => {
  it('are the only puzzles in this public repo', () => {
    expect(files).toEqual(Array.from({ length: PRACTICE_PUZZLES }, (_, i) => `${i + 1}.json`));
    // The real ones would be here, for everyone to read.
    expect(existsSync(new URL('../public/puzzles', import.meta.url))).toBe(false);
  });

  it.each(files)('%s is complete and has the right number', (name) => {
    expect(name).toBe(`${read(name).number}.json`);
  });

  it('never use a place twice', () => {
    const ids = files.flatMap((name) => read(name).rounds.map((place) => place.id));

    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(files)("%s doesn't give its answers away", (name) => {
    for (const { title, startingClues, extraClues } of read(name).rounds) {
      // In all ten names the first word is the telling one, such as "Yalta" or "Tunguska".
      const [tellingWord = title] = title.split(' ');

      expect([...startingClues, ...extraClues].join('\n')).not.toMatch(
        new RegExp(tellingWord, 'i'),
      );
    }
  });
});

describe('chooseGame', () => {
  const noon = new Date('2026-12-29T12:00:00');

  it("plays today's game", () => {
    expect(chooseGame('', noon)).toEqual({
      file: '/puzzles/2026-12-29.json',
      day: '2026-12-29',
      saveName: '2026-12-29',
      title: 'December 29',
      link: '/',
    });
  });

  it('has another puzzle from midnight on', () => {
    const lastMinute = chooseGame('', new Date('2026-12-29T23:59:00'));
    const midnight = chooseGame('', new Date('2026-12-30T00:00:00'));

    expect(lastMinute).toEqual(chooseGame('', noon));
    expect(midnight).toMatchObject({ file: '/puzzles/2026-12-30.json', day: '2026-12-30' });
  });

  it.each([
    ['?practice=1', '/practice/1.json', 'practice-1', 'Practice 1', '?practice=2'],
    ['?practice=2', '/practice/2.json', 'practice-2', 'Practice 2', '?practice=1'],
  ])('plays the practice puzzle in "%s"', (search, file, saveName, title, linkToNext) => {
    expect(chooseGame(search, noon)).toEqual({
      file,
      day: null,
      saveName,
      title,
      link: search,
      linkToNext,
    });
  });

  it.each(['?practice=0', '?practice=3', '?practice=1.5', '?practice=length', '?practice='])(
    'plays today\'s game for "%s"',
    (search) => {
      expect(chooseGame(search, noon).day).toBe('2026-12-29');
    },
  );
});
