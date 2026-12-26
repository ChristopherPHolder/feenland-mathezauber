/**
 * The machine in the old oak: places for parts in a triangle, one more in every row. A nut is let go
 * at the top. Every part sends it on to the left or to the right, into the next row, and at the
 * bottom it lands on one of the places there, one more than the last row has.
 */
export type Way = -1 | 1;
/**
 * A board sends every nut to its side, a crossing on the way it came, a mushroom back to where it
 * came from. A switch tips over with every nut. Twins are switches on one rope: when one of them
 * tips, the other does too. On the owl nothing rolls on.
 */
export type PartId = 'board' | 'cross' | 'switch' | 'twin' | 'mushroom' | 'owl';
export interface Part {
  readonly id: PartId;
  /** Where it sends the next nut. Crossings and mushrooms look at where it comes from. */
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
  /** The owl is there: the nut lies on its head. */
  readonly owl?: true;
}
/** The way of one nut. */
export interface Roll {
  readonly steps: readonly Step[];
  /** Where it lands, or null when it fell out. */
  readonly lands: number | null;
}
/** Does it lean to one side? */
export const leans = ({ id }: Part): boolean => id === 'board' || id === 'switch' || id === 'twin';
export const over = (way: Way): Way => -way as Way;
/** The parts after a nut has rolled over this place. */
export function tipped(parts: Parts, place: number): Parts {
  const id = parts[place]?.id;
  if (id !== 'switch' && id !== 'twin') return parts;
  return parts.map((part, n) =>
    part && (n === place || (id === 'twin' && part.id === 'twin'))
      ? { id: part.id, way: over(part.way) }
      : part,
  );
}
/** Lets one nut roll. Every switch it passes tips over. */
export function rollOne(
  rows: number,
  parts: Parts,
): { readonly roll: Roll; readonly parts: Parts } {
  let next = parts;
  const steps: Step[] = [];
  let [n, came]: [number, Way] = [0, 1];
  for (let row = 0; row < rows; row++) {
    const place = placeAt(row, n);
    const part = next[place];
    if (!part || part.id === 'owl') {
      steps.push(part ? { place, way: null, owl: true } : { place, way: null });
      return { roll: { steps, lands: null }, parts: next };
    }
    const way: Way = part.id === 'cross' ? came : part.id === 'mushroom' ? over(came) : part.way;
    next = tipped(next, place);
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

/** Turns this board over. */
export const turned = (parts: Parts, place: number): Parts =>
  parts.map((part, n) => (part && n === place ? { ...part, way: over(part.way) } : part));
export interface Turning {
  /** The boards that were turned, from the top down. */
  readonly places: readonly number[];
  readonly lands: number;
}
/** Everything that happens to one nut when so many of the boards on its way are turned over. */
export function* turnings(rows: number, parts: Parts, turns: number, from = 0): Generator<Turning> {
  const { steps, lands } = rollOne(rows, parts).roll;
  if (!turns) {
    if (lands !== null) yield { places: [], lands };
    return;
  }
  for (const { place } of steps.slice(from)) {
    if (parts[place]?.id !== 'board') continue;
    for (const one of turnings(rows, turned(parts, place), turns - 1, rowOf(place) + 1))
      yield { ...one, places: [place, ...one.places] };
  }
}
/** On how many ways boards can lead a nut there past the owls. */
export function waysTo(rows: number, owls: ReadonlySet<number>, lands: number, place = 0): number {
  if (owls.has(place)) return 0;
  const [row, n] = [rowOf(place), columnOf(place)];
  if (row === rows) return n === lands ? 1 : 0;
  return [n, n + 1].reduce((sum, to) => sum + waysTo(rows, owls, lands, placeAt(row + 1, to)), 0);
}
