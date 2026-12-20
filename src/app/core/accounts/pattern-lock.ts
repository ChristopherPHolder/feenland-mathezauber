/**
 * The kids' pattern lock (issue #603), shared by the app and the Worker: a 3 × 3 grid of dots,
 * numbered 0–8 row by row,
 *
 * ```
 * 0 1 2
 * 3 4 5
 * 6 7 8
 * ```
 *
 * and a pattern is the dots a finger drew through, in order: 4 to 9 different dots. As on an
 * Android phone, a straight move over a dot not used yet takes that dot on the way (0 → 2 is
 * 0, 1, 2), so every pattern can be drawn without lifting the finger, and tapping dots in order
 * builds the same pattern as drawing through them. Pure: no Angular, no browser.
 */
export type Pattern = readonly number[];

/** Dots on the grid, and per row. */
export const PATTERN_DOTS = 9;
export const PATTERN_COLUMNS = 3;
/** The fewest dots a pattern has, and how many a new pattern from the server has. */
export const PATTERN_MIN_LENGTH = 4;

const isDot = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) < PATTERN_DOTS;

/** The dot exactly halfway between two dots on a straight line (0 and 8 → 4), if there is one. */
export function dotBetween(from: number, to: number): number | null {
  const [fromRow, fromColumn] = [Math.floor(from / 3), from % 3];
  const [toRow, toColumn] = [Math.floor(to / 3), to % 3];
  if ((fromRow + toRow) % 2 !== 0 || (fromColumn + toColumn) % 2 !== 0) return null;
  const middle = ((fromRow + toRow) / 2) * 3 + (fromColumn + toColumn) / 2;
  return middle === from || middle === to ? null : middle;
}

/**
 * The pattern after the finger reaches `dot`: unchanged for a dot already used (the line passes
 * over it), else the dot, after the unused dot it jumped over if any.
 */
export function addDot(pattern: Pattern, dot: number): Pattern {
  if (!isDot(dot) || pattern.includes(dot)) return pattern;
  const last = pattern.at(-1);
  const middle = last === undefined ? null : dotBetween(last, dot);
  return middle !== null && !pattern.includes(middle)
    ? [...pattern, middle, dot]
    : [...pattern, dot];
}

/** Whether `value` is a pattern a finger can draw: 4–9 different dots, no unused dot jumped. */
export function isPattern(value: unknown): value is Pattern {
  if (!Array.isArray(value) || value.length < PATTERN_MIN_LENGTH || value.length > PATTERN_DOTS) {
    return false;
  }
  if (!value.every(isDot) || new Set(value).size !== value.length) return false;
  return value.every((dot: number, i) => {
    const middle = i === 0 ? null : dotBetween(value[i - 1] as number, dot);
    return middle === null || value.slice(0, i).includes(middle);
  });
}

/**
 * A random pattern of `length` dots, each step to a dot the finger can reach next without
 * jumping an unused one, so the pattern draws exactly as it is shown. `randomInt(n)` gives a
 * whole number from 0 to n − 1 (the Worker passes a cryptographic one).
 */
export function randomPattern(
  randomInt: (n: number) => number,
  length = PATTERN_MIN_LENGTH,
): Pattern {
  const pattern: number[] = [randomInt(PATTERN_DOTS)];
  while (pattern.length < length) {
    const last = pattern.at(-1) ?? 0;
    const reachable = Array.from({ length: PATTERN_DOTS }, (_, dot) => dot).filter((dot) => {
      if (pattern.includes(dot)) return false;
      const middle = dotBetween(last, dot);
      return middle === null || pattern.includes(middle);
    });
    pattern.push(reachable[randomInt(reachable.length)] ?? 0);
  }
  return pattern;
}
