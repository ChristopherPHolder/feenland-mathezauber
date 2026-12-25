/**
 * The machine in the old oak: places for parts in a triangle, one more in every row. A nut is let go
 * at the top. Every part sends it on to the left or to the right, into the next row, and at the
 * bottom it lands on one of the places there, one more than the last row has.
 */
export type Way = -1 | 1;
export type PartId = 'board' | 'cross' | 'switch';
export interface Part {
  readonly id: PartId;
  /** Where it sends the next nut. A crossing lets every nut go on the way it came. */
  readonly way: Way;
}
export type Parts = readonly (Part | null)[];

export const placesIn = (rows: number): number => (rows * (rows + 1)) / 2;
export const placeAt = (row: number, n: number): number => placesIn(row) + n;
export const rowOf = (place: number): number => Math.floor((Math.sqrt(8 * place + 1) - 1) / 2);
export const columnOf = (place: number): number => place - placesIn(rowOf(place));

export interface Step {
  readonly place: number;
  /** Null: nothing is there, and the nut drops out of the machine. */
  readonly way: Way | null;
}
/** The way of one nut. */
export interface Roll {
  readonly steps: readonly Step[];
  /** Where it lands, or null when it fell out. */
  readonly lands: number | null;
}
/** Lets one nut roll. Every switch it passes tips over. */
export function rollOne(
  rows: number,
  parts: Parts,
): { readonly roll: Roll; readonly parts: Parts } {
  const next = [...parts];
  const steps: Step[] = [];
  let [n, came]: [number, Way] = [0, 1];
  for (let row = 0; row < rows; row++) {
    const place = placeAt(row, n);
    const part = next[place];
    if (!part) {
      steps.push({ place, way: null });
      return { roll: { steps, lands: null }, parts: next };
    }
    const way: Way = part.id === 'cross' ? came : part.way;
    if (part.id === 'switch') next[place] = { id: 'switch', way: -way as Way };
    steps.push({ place, way });
    came = way;
    if (way > 0) n++;
  }
  return { roll: { steps, lands: n }, parts: next };
}
/** One nut after the other. */
export function rollAll(
  rows: number,
  parts: Parts,
  nuts: number,
): { readonly rolls: readonly Roll[]; readonly parts: Parts } {
  const rolls: Roll[] = [];
  for (let k = 0; k < nuts; k++) {
    const one = rollOne(rows, parts);
    rolls.push(one.roll);
    parts = one.parts;
  }
  return { rolls, parts };
}
/** How many of them land on every place at the bottom. */
export const sharesOf = (rows: number, rolls: readonly Roll[]): readonly number[] =>
  Array.from({ length: rows + 1 }, (_, n) => rolls.filter(({ lands }) => lands === n).length);
/** Can a nut that is here still get there? */
export const reaches = (rows: number, place: number, lands: number): boolean =>
  lands >= columnOf(place) && lands <= columnOf(place) + rows - rowOf(place);
