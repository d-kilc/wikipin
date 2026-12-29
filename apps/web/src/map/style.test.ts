import { expect, it } from 'vitest';
import { mapStyle } from './style.ts';

it('has no layer that could show a name, because a name gives the answer away', () => {
  expect(mapStyle.layers.map(({ type }) => type)).not.toContain('symbol');
});
