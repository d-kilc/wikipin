/** Until there is a puzzle every day, the game offers these. The files are in public/puzzles. */
export const PRACTICE_PUZZLES = ['practice-1', 'practice-2'] as const;

export type Practice = ReturnType<typeof choosePractice>;

/** The puzzle named in the address, such as `?practice=2`, or else the first one. */
export function choosePractice(search: string) {
  const asked = Number(new URLSearchParams(search).get('practice')) - 1;
  const index = asked in PRACTICE_PUZZLES ? asked : 0;
  const next = (index + 1) % PRACTICE_PUZZLES.length;

  return {
    name: PRACTICE_PUZZLES[index] ?? PRACTICE_PUZZLES[0],
    label: `Practice puzzle ${index + 1}`,
    shortName: `practice ${index + 1}`,
    link: `?practice=${index + 1}`,
    linkToNext: `?practice=${next + 1}`,
  };
}
