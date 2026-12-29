import { expect, it } from 'vitest';
import { kindOf } from './borders.ts';

it.each([
  { FEATURECLA: 'International boundary (verify)', TYPE: 'Land', kind: 'agreed' },
  { FEATURECLA: 'Disputed (please verify)', TYPE: 'Land', kind: 'disputed' },
  { FEATURECLA: 'Line of control (please verify)', TYPE: 'Land', kind: 'disputed' },
  { FEATURECLA: 'Lease limit', TYPE: 'Land', kind: 'left out' },
  { FEATURECLA: 'International boundary (verify)', TYPE: 'Water Indicator', kind: 'left out' },
  { FEATURECLA: 'Indefinite (please verify)', TYPE: 'Water Indicator', kind: 'left out' },
  { FEATURECLA: 'Disputed (please verify)', TYPE: 'Water Indicator', kind: 'disputed' },
])('$FEATURECLA, $TYPE: $kind', ({ kind, ...properties }) => {
  expect(kindOf(properties)).toBe(kind);
});
