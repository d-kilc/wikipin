import { describe, expect, it } from 'vitest';
import { chooseClues } from './choose.ts';
import type { Clue, Level } from './clues.ts';

const clues = (texts: Partial<Record<Level, string[]>>): Clue[] =>
  Object.entries(texts).flatMap(([level, list]) =>
    list.map((text) => ({ text, level: level as Level })),
  );

/** Every clue is equally common, unless the test says otherwise. */
const howCommon =
  (common: Record<string, number> = {}) =>
  ({ text }: Clue) =>
    common[text] ?? 1;

const machuPicchu = clues({
  vague: ['Citadels', 'Archaeoastronomy', '1911 archaeological discoveries', 'Terraced farms'],
  region: ['Inca'],
  country: ['Ruins in Peru'],
  near: ['Archaeological sites in the Department of Cusco'],
});

describe('chooseClues', () => {
  it('starts vague and ends with the strongest clue', () => {
    expect(chooseClues(machuPicchu, howCommon({ 'Terraced farms': 5 }))).toEqual({
      startingClues: ['Citadels', 'Archaeoastronomy', '1911 archaeological discoveries'],
      extraClues: ['Inca', 'Ruins in Peru', 'Archaeological sites in the Department of Cusco'],
    });
  });

  it('uses another vague clue when there is no region', () => {
    const chosen = chooseClues(
      machuPicchu.filter(({ level }) => level !== 'region'),
      howCommon({ 'Terraced farms': 5 }),
    );
    expect(chosen?.extraClues[0]).toBe('Terraced farms');
  });

  it('prefers clues that few places have', () => {
    const chosen = chooseClues(machuPicchu, howCommon({ Citadels: 90 }));
    expect(chosen?.startingClues).not.toContain('Citadels');
  });

  it('does not say nearly the same thing twice', () => {
    const chosen = chooseClues(
      clues({
        vague: ['Hill castles', 'Castles', 'Hill forts and castles', 'Museums', 'Film locations'],
        country: ['Castles in Peru', 'Museums in Peru', '1450s in Peru', 'Hotels in Peru'],
      }),
      howCommon(),
    );
    expect(chosen?.startingClues).toEqual(['Hill castles', 'Museums', 'Film locations']);
  });

  it('starts with one year if possible, and never with three', () => {
    const chosen = chooseClues(
      clues({
        vague: ['1911 discoveries', '1450s establishments', 'Citadels', '1912 books', 'Ruins'],
        country: ['Hotels in Peru', 'Tourism in Peru', 'Mountains of Peru'],
      }),
      howCommon({ Ruins: 9, Citadels: 9 }),
    );
    expect(chosen?.startingClues.filter((text) => /\d/.test(text)).length).toBe(1);

    const strong = clues({ country: ['Hotels in Peru', 'Tourism in Peru', 'Mountains of Peru'] });
    const twoYears = clues({ vague: ['1911 discoveries', '1450s establishments', 'Citadels'] });
    expect(chooseClues([...twoYears, ...strong], howCommon())).not.toBe(null);
    const sameYear = clues({ vague: ['Ruins', 'Forts built in 1911', 'Hotels built in 1912'] });
    expect(chooseClues([...sameYear, ...strong], howCommon())).toBe(null);
    const threeYears = clues({ vague: ['1911 discoveries', '1450s establishments', '1912 books'] });
    expect(chooseClues([...threeYears, ...strong], howCommon())).toBe(null);
  });

  it('lets the third clue name a part of the world when there are only two vague ones', () => {
    const strong = clues({ country: ['Hotels in Peru', 'Tourism in Peru', 'Mountains of Peru'] });
    const places = clues({
      vague: ['Citadels', 'Terraced farms'],
      region: ['History of the Andes'],
    });
    expect(chooseClues([...places, ...strong], howCommon())?.startingClues).toEqual([
      'Citadels',
      'Terraced farms',
      'History of the Andes',
    ]);
    const onlyOne = places.filter(({ text }) => text !== 'Citadels');
    const more = clues({ region: ['Rivers of Asia'] });
    expect(chooseClues([...onlyOne, ...more, ...strong], howCommon())).toBe(null);
  });

  it('never starts with a hint that points to one country', () => {
    const strong = clues({ country: ['Hotels in Peru', 'Tourism in Peru', 'Mountains of Peru'] });
    const places = clues({ vague: ['Citadels', 'Terraced farms'], hint: ['Battles of Chile'] });
    expect(chooseClues([...places, ...strong], howCommon())).toBe(null);
  });

  it('refuses a place without enough clues, or without a strong one', () => {
    expect(chooseClues(clues({ vague: ['A', 'B'], country: ['C', 'D', 'E'] }), howCommon())).toBe(
      null,
    );
    expect(
      chooseClues(clues({ vague: ['A', 'B', 'C', 'D'], region: ['E', 'F'] }), howCommon()),
    ).toBe(null);
  });
});
