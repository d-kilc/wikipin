import { describe, expect, it } from 'vitest';
import { joinLines } from './join.ts';
import type { Line } from './sources.ts';

describe('joinLines', () => {
  it('joins lines that continue each other, whichever way they run', () => {
    const pieces: Line[] = [
      [
        [1, 0],
        [2, 0],
      ],
      [
        [1, 0],
        [0, 0],
      ],
      [
        [3, 5],
        [2, 0],
      ],
    ];

    expect(joinLines(pieces)).toEqual([
      [
        [0, 0],
        [1, 0],
        [2, 0],
        [3, 5],
      ],
    ]);
  });

  it('stops where three borders meet', () => {
    const pieces: Line[] = [
      [
        [0, 0],
        [1, 0],
      ],
      [
        [1, 0],
        [2, 0],
      ],
      [
        [1, 0],
        [1, 1],
      ],
    ];

    expect(joinLines(pieces)).toEqual(pieces);
  });

  it('joins the pieces around an enclave into a closed line', () => {
    const pieces: Line[] = [
      [
        [0, 0],
        [1, 0],
        [1, 1],
      ],
      [
        [1, 1],
        [0, 1],
        [0, 0],
      ],
    ];

    expect(joinLines(pieces)).toEqual([
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
        [0, 0],
      ],
    ]);
  });

  it('keeps a closed line as it is', () => {
    const enclave: Line = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
    ];

    expect(joinLines([enclave])).toEqual([enclave]);
  });
});
