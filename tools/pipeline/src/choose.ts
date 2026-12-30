import type { Place } from '@wikiplace/core';
import { type Clue, LEVELS, type Level } from './clues.ts';
import { isRelated, wordsOf } from './words.ts';

type Chosen = Pick<Place, 'startingClues' | 'extraClues'>;

/** What each extra clue should be, best first. */
const EXTRA_CLUES: Level[][] = [
  ['region', 'hint', 'vague', 'country'],
  ['country', 'hint', 'region'],
  ['near', 'country'],
];

/**
 * Chooses three clues to start with, and three that give away more and more. Returns nothing if a
 * place doesn't have them. The first three are vague. If there are only two of those, the third may
 * name a part of the world.
 *
 * `howCommon` tells how many places have a clue. The ones that few places have say more.
 */
export function chooseClues(
  clues: readonly Clue[],
  howCommon: (clue: Clue) => number,
): Chosen | null {
  const byRarity = clues.toSorted((a, b) => howCommon(a) - howCommon(b));
  const chosen: Clue[] = [];

  const choose = (levels: readonly Level[], isAllowed: (clue: Clue) => boolean): boolean => {
    for (const level of levels) {
      const next = byRarity.find((clue) => clue.level === level && isAllowed(clue));
      if (next) return chosen.push(next) > 0;
    }
    return false;
  };

  const chooseStart = (level: Level, mostYears: number) =>
    choose(
      [level],
      (clue) =>
        chosen.every((other) => !isTooAlike(clue, other)) &&
        [...chosen, clue].filter(isYear).length <= mostYears,
    );
  for (let i = 0; i < 3; i++) {
    const isLast = i === 2;
    const isChosen =
      chooseStart('vague', 1) || chooseStart('vague', 2) || (isLast && chooseStart('region', 2));
    if (!isChosen) return null;
  }

  // These often share the name of a country, so they may be a little more alike.
  const isNew = (clue: Clue) => !chosen.some((other) => likeness(clue, other) > 0.5);
  for (const levels of EXTRA_CLUES) if (!choose(levels, isNew)) return null;

  const texts = chosen.map(({ text }) => text);
  const extra = chosen.slice(3).toSorted((a, b) => strength(a) - strength(b));
  return { startingClues: texts.slice(0, 3), extraClues: extra.map(({ text }) => text) };
}

const strength = ({ level }: Clue) => LEVELS.indexOf(level);

const isYear = ({ text }: Clue) => /\d/.test(text);

/** Two years must be about different things, not a temple and a building completed in the same one. */
const isTooAlike = (a: Clue, b: Clue) =>
  isYear(a) && isYear(b) ? likeness(a, b) > 0 : likeness(a, b) >= 0.5;

/** How many words of the shorter clue are in the other one too. "Castles" and "Hill castles": 1. */
function likeness(a: Clue, b: Clue): number {
  const [short = [], long = []] = [keywords(a), keywords(b)].toSorted(
    (x, y) => x.length - y.length,
  );
  if (a === b || short.length === 0) return 1;
  return short.filter((x) => long.some((y) => isRelated(x, y, 1))).length / short.length;
}

const keywords = ({ text }: Clue) =>
  wordsOf(text.toLowerCase()).filter((word) => !SMALL_WORDS.has(word));

const SMALL_WORDS = new Set('a an and at by for from in of on or the to with'.split(' '));
