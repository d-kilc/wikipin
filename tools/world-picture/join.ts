import type { Line } from './sources.ts';

/**
 * Joins lines that continue each other.
 *
 * Natural Earth cuts its borders into almost 8,000 pieces. Most are too short to show up in a tile
 * of the whole world, so they are left out, and the borders get gaps.
 */
export function joinLines(lines: Line[]): Line[] {
  const linesAt = new Map<string, Line[]>();
  for (const line of lines) {
    for (const end of [line[0], line.at(-1)]) {
      linesAt.set(String(end), [...(linesAt.get(String(end)) ?? []), line]);
    }
  }

  const used = new Set<Line>();

  /** Goes on from the last point of a line, as long as exactly one other line starts or ends there. */
  function follow(line: Line): Line {
    const joined = [...line];
    for (;;) {
      const end = String(joined.at(-1));
      const here = linesAt.get(end) ?? [];
      const next = here.length === 2 ? here.find((one) => !used.has(one)) : undefined;
      if (!next) return joined;

      used.add(next);
      joined.push(...(String(next[0]) === end ? next : next.toReversed()).slice(1));
    }
  }

  return lines.flatMap((line) => {
    if (used.has(line)) return [];
    used.add(line);
    return [follow(follow(line).toReversed()).toReversed()];
  });
}
