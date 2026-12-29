import { readdirSync, readFileSync } from 'node:fs';
import { parsePuzzle } from '@wikiplace/core';
import { describe, expect, it } from 'vitest';
import { choosePractice, PRACTICE_PUZZLES } from './practice.ts';

const folder = new URL('../public/puzzles/', import.meta.url);
const files = readdirSync(folder).filter((name) => name.endsWith('.json'));
const read = (name: string) => parsePuzzle(JSON.parse(readFileSync(new URL(name, folder), 'utf8')));

describe('the practice puzzles', () => {
  it('are the only puzzles in this public repo', () => {
    expect(files).toEqual(PRACTICE_PUZZLES.map((name) => `${name}.json`));
  });

  it.each(files)('%s is complete and has the right number', (name) => {
    expect(name).toBe(`practice-${read(name).number}.json`);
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

describe('choosePractice', () => {
  it.each([
    ['', 'practice-1', '?practice=1', '?practice=2'],
    ['?practice=1', 'practice-1', '?practice=1', '?practice=2'],
    ['?practice=2', 'practice-2', '?practice=2', '?practice=1'],
  ])('opens the puzzle in "%s" and links to both', (search, name, link, linkToNext) => {
    expect(choosePractice(search)).toMatchObject({ name, link, linkToNext });
  });

  it.each(['?practice=0', '?practice=3', '?practice=1.5', '?practice=length', '?practice='])(
    'opens the first puzzle for "%s"',
    (search) => {
      expect(choosePractice(search).name).toBe('practice-1');
    },
  );
});
