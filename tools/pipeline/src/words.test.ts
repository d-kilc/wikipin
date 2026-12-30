import { describe, expect, it } from 'vitest';
import { hasName, isRelated, wordsOf } from './words.ts';

describe('wordsOf', () => {
  it('drops accents, signs and possessives', () => {
    expect(wordsOf("Teotihuacán (Xi'an's old-town)")).toEqual([
      'Teotihuacan',
      'Xi',
      'an',
      'old',
      'town',
    ]);
  });
});

describe('hasName', () => {
  it('finds whole names only', () => {
    const text = wordsOf('Communities on the Niger River');
    expect(hasName(text, ['Niger', 'River'])).toBe(true);
    expect(hasName(text, ['Nig'])).toBe(false);
    expect(hasName(text, ['River', 'Niger'])).toBe(false);
  });

  it('tells names from ordinary words by their capitals', () => {
    expect(hasName(wordsOf('A nice view'), ['Nice'])).toBe(false);
  });
});

describe('isRelated', () => {
  it('recognises a word with another ending', () => {
    expect(isRelated('Sicily', 'Sicilian', 1)).toBe(true);
    expect(isRelated('Pompeii', 'Pompeian', 1)).toBe(true);
    expect(isRelated('Florence', 'Florentine', 2)).toBe(true);
  });

  it('keeps similar names apart', () => {
    expect(isRelated('Austria', 'Australia', 1)).toBe(false);
    expect(isRelated('Iran', 'Iraq', 1)).toBe(false);
    expect(isRelated('Mali', 'Malta', 1)).toBe(false);
  });
});
