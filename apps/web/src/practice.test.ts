import { readdirSync, readFileSync } from 'node:fs';
import { parsePuzzle } from '@wikiplace/core';
import { describe, expect, it } from 'vitest';

const folder = new URL('../public/puzzles/', import.meta.url);
const files = readdirSync(folder).filter((name) => name.endsWith('.json'));
const read = (name: string) => parsePuzzle(JSON.parse(readFileSync(new URL(name, folder), 'utf8')));

describe('the practice puzzles', () => {
  it('are the only puzzles in this public repo', () => {
    expect(files).toEqual(['practice-1.json', 'practice-2.json']);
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
