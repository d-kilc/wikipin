/** The words of a text, without accents, so that "Teotihuacán" and "Teotihuacan" are the same. */
export const wordsOf = (text: string): string[] =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/['’]s\b/g, '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

/** Whether the words of a name stand next to each other in a text. Capitals count. */
export function hasName(text: readonly string[], name: readonly string[]): boolean {
  if (name.length === 0) return false;
  return text.some((_, start) => name.every((word, i) => text[start + i] === word));
}

/**
 * Whether two words have the same beginning, like "Sicily" and "Sicilian". `loose` is how many
 * letters of the shorter one may be different at its end.
 */
export function isRelated(a: string, b: string, loose: 1 | 2): boolean {
  const [x, y] = [a.toLowerCase(), b.toLowerCase()];
  if (x === y) return true;
  const shorter = Math.min(x.length, y.length);
  let same = 0;
  while (same < shorter && x[same] === y[same]) same++;
  return same >= Math.max(4, shorter - loose);
}
