/**
 * Puzzle squares: four crates in a 2 × 2 square, and on each side a sign with the sum of the two
 * crates beside it. Fields 0 to 3 are the crates, row by row; 4 to 7 the signs at the top, on the
 * right, at the bottom and on the left.
 */
export const CRATES = [0, 1, 2, 3] as const;
export const SIGNS = [4, 5, 6, 7] as const;
/**
 * Some wagons have one more sign in the middle, where the four crates meet: it adds up the crate
 * at the top left and the one at the bottom right. A square without it has eight fields.
 */
export const MIDDLE = 8;
export const FIELDS = [...CRATES, ...SIGNS, MIDDLE] as const;

/** The two crates each sign adds up. */
export const SIDES: Readonly<Record<number, readonly [number, number]>> = {
  4: [0, 1],
  5: [1, 3],
  6: [2, 3],
  7: [0, 2],
  [MIDDLE]: [0, 3],
};

/** Eight or nine numbers, some of them still missing. */
export type Square = readonly (number | null)[];

/** The whole square that belongs to these four crates. */
export function squareOf(crates: readonly number[], middle = false): readonly number[] {
  return [
    ...crates,
    ...(middle ? [...SIGNS, MIDDLE] : SIGNS).map((sign) =>
      SIDES[sign]!.reduce((sum, at) => sum + crates[at]!, 0),
    ),
  ];
}

/** The signs whose two crates do not make their sum. A side with a number missing is not wrong yet. */
export function wrongSides(square: Square): readonly number[] {
  return [...SIGNS, MIDDLE].filter((sign) => {
    const [a, b] = SIDES[sign]!;
    const [one, other, sum] = [square[a], square[b], square[sign]];
    return one != null && other != null && sum != null && one + other !== sum;
  });
}

export const isFull = (square: Square): boolean => square.every((one) => one !== null);
/** Every number is there and every side adds up. */
export const fits = (square: Square): boolean => isFull(square) && !wrongSides(square).length;

/** Every way to fill the crates so that all the numbers given fit; none below 0. */
export function fillSquare(given: Square): readonly (readonly number[])[] {
  const most = Math.max(0, ...given.map((one) => one ?? 0));
  const found: (readonly number[])[] = [];
  const range = (at: number) =>
    given[at] != null ? [given[at]] : Array.from({ length: most + 1 }, (_, n) => n);
  for (const a of range(0))
    for (const b of range(1)) {
      if (given[4] != null && a + b !== given[4]) continue;
      for (const c of range(2)) {
        if (given[7] != null && a + c !== given[7]) continue;
        for (const d of range(3)) {
          if (given[5] != null && b + d !== given[5]) continue;
          if (given[6] != null && c + d !== given[6]) continue;
          if (given[MIDDLE] != null && a + d !== given[MIDDLE]) continue;
          found.push(squareOf([a, b, c, d], given.length > MIDDLE));
        }
      }
    }
  return found;
}

/** One sum on the way: the side it is on, the field it gives, and whether it takes away. */
export interface SquareStep {
  readonly sign: number;
  readonly field: number;
  readonly minus: boolean;
}

/**
 * Fills a square side by side, as a child does: two numbers of a side give the third. Stops where
 * no side has two numbers left; a square of nothing but signs has no such first step.
 */
export function squareSteps(given: Square): readonly SquareStep[] {
  const square = [...given];
  const steps: SquareStep[] = [];
  for (;;) {
    // A sum is easier than what is missing to one, so it comes first.
    const sides = SIGNS.flatMap((sign) => {
      const all = [...SIDES[sign]!, sign];
      const open = all.filter((at) => square[at] == null);
      return open.length === 1 ? [{ sign, field: open[0]!, minus: open[0] !== sign }] : [];
    });
    const step = sides.find(({ minus }) => !minus) ?? sides[0];
    if (!step) return steps;
    const [a, b] = SIDES[step.sign]!;
    square[step.field] = step.minus
      ? square[step.sign]! - (step.field === a ? square[b]! : square[a]!)
      : square[a]! + square[b]!;
    steps.push(step);
  }
}
