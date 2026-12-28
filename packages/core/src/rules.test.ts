import { describe, expect, it } from 'vitest';
import { RULES } from './rules.ts';

describe('RULES', () => {
  it('makes every extra clue cost something, but never everything', () => {
    const multipliers = [...RULES.clueMultipliers];

    expect(multipliers[0]).toBe(1);
    expect(multipliers).toEqual([...new Set(multipliers)].sort((a, b) => b - a));
    expect(Math.min(...multipliers)).toBeGreaterThan(0);
  });
});
