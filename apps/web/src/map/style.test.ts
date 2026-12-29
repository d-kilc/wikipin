import { expect, it } from 'vitest';
import { LABELS, mapStyle } from './style.ts';

const withNames = mapStyle.layers.filter(({ type }) => type === 'symbol');

it('hides every name at first, because names make the game much easier', () => {
  expect(withNames).not.toHaveLength(0);
  for (const { id, layout } of withNames) {
    expect(layout, id).toMatchObject({ visibility: 'none' });
  }
});

it('lets the switch reach every name', () => {
  expect(LABELS).toEqual(withNames.map(({ id }) => id));
});
