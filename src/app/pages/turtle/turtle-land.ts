import { pick, type Random } from '../../core/random';

// The rules of Turtle Land: which tiles there are, where they fit, and what a land is worth.
// Nothing here knows about pictures, so rivals and tests can play whole lands with it.

/** What can grow on the shell. Every landscape has an animal of its own. */
export const LANDS = ['meadow', 'forest', 'lake', 'sand', 'mountain'] as const;
export type Land = (typeof LANDS)[number];

/** One field of the shell: a landscape, and how many houses stand on it. */
export interface Field {
  readonly land: Land;
  readonly houses: number;
}
/** A double tile: two fields side by side. */
export interface Tile {
  readonly id: number;
  readonly halves: readonly [Field, Field];
}
/** Nothing yet, a stone where nothing can grow, a rainbow that belongs to everybody, or a field. */
export type Spot = Field | 'stone' | 'rainbow' | null;
export interface Shell {
  readonly cols: number;
  readonly rows: number;
  readonly spots: readonly Spot[];
  /** An animal that waits on a free spot for its landscape, to build a house there. */
  readonly guests?: Readonly<Record<number, Land>>;
}

/** Which way the second half lies from the first one: right, down, left, up. */
export type Turn = 0 | 1 | 2 | 3;
/** Where a tile lies: the spot of its first half, and which way it is turned. */
export interface Place {
  readonly at: number;
  readonly turn: Turn;
}

export const isField = (spot: Spot): spot is Field => spot !== null && typeof spot === 'object';

/** The spot beside another one, or null past the edge. */
export function beside({ cols, rows }: Pick<Shell, 'cols' | 'rows'>, at: number, turn: Turn) {
  const col = (at % cols) + [1, 0, -1, 0][turn]!;
  const row = Math.floor(at / cols) + [0, 1, 0, -1][turn]!;
  return col < 0 || col >= cols || row < 0 || row >= rows ? null : row * cols + col;
}
const TURNS: readonly Turn[] = [0, 1, 2, 3];
const around = (shell: Pick<Shell, 'cols' | 'rows'>, at: number): readonly number[] =>
  TURNS.map((turn) => beside(shell, at, turn)).filter((one) => one !== null);

/** The two spots a tile would cover, or null where it does not fit. */
export function coveredBy(shell: Shell, { at, turn }: Place): readonly [number, number] | null {
  const other = beside(shell, at, turn);
  return shell.spots[at] === null && other !== null && shell.spots[other] === null
    ? [at, other]
    : null;
}
/** Every place where a tile fits. Turned round, a tile covers the same two spots the other way. */
export function placesOn(shell: Shell): readonly Place[] {
  return shell.spots.flatMap((_, at) =>
    TURNS.map((turn) => ({ at, turn })).filter((place) => coveredBy(shell, place)),
  );
}
/** A tile as it is once it lies here: a guest who gets its landscape builds a house on it. */
export function settled({ guests }: Shell, tile: Tile, covered: readonly [number, number]): Tile {
  if (!guests || !covered.some((at) => guests[at])) return tile;
  const [one, two] = covered.map((at, half) => {
    const field = tile.halves[half]!;
    return guests[at] === field.land ? { ...field, houses: field.houses + 1 } : field;
  });
  return { ...tile, halves: [one!, two!] };
}
export function lay(shell: Shell, tile: Tile, place: Place): Shell {
  const covered = coveredBy(shell, place);
  if (!covered) return shell;
  const spots = [...shell.spots];
  const { halves } = settled(shell, tile, covered);
  covered.forEach((spot, half) => (spots[spot] = halves[half]!));
  return { ...shell, spots };
}

// ---- What it is worth ------------------------------------------------------------------------------

/**
 * Fields of one landscape that hang together. From every house one animal moves to each field. A
 * rainbow counts for every landscape that touches it, and joins what lies on its other sides.
 */
export interface Region {
  readonly land: Land;
  readonly fields: readonly number[];
  readonly houses: number;
}
export const animalsOf = ({ fields, houses }: Region): number => fields.length * houses;

export function regionsOf(shell: Shell): readonly Region[] {
  // A rainbow is seen once by every landscape.
  let seen = new Set<number>();
  const regions: Region[] = [];
  shell.spots.forEach((spot, start) => {
    if (!isField(spot) || seen.has(start)) return;
    const fields: number[] = [];
    const open = [start];
    seen = new Set([...seen].filter((at) => shell.spots[at] !== 'rainbow')).add(start);
    let houses = 0;
    for (let at = open.pop(); at !== undefined; at = open.pop()) {
      fields.push(at);
      const here = shell.spots[at]!;
      if (isField(here)) houses += here.houses;
      for (const next of around(shell, at)) {
        const other = shell.spots[next]!;
        if (seen.has(next)) continue;
        if (other !== 'rainbow' && (!isField(other) || other.land !== spot.land)) continue;
        seen.add(next);
        open.push(next);
      }
    }
    regions.push({ land: spot.land, fields: fields.sort((a, b) => a - b), houses });
  });
  return regions;
}
export const animalsOn = (shell: Shell): number =>
  regionsOf(shell).reduce((sum, region) => sum + animalsOf(region), 0);

/** How many more animals a tile would bring here. The same as laying it and counting, but quick. */
export function gainOf(
  shell: Shell,
  regions: readonly Region[],
  laid: Tile,
  covered: readonly [number, number],
): number {
  const tile = settled(shell, laid, covered);
  const joined = covered.map((spot, half) => {
    const beside = around(shell, spot);
    const { land } = tile.halves[half]!;
    return regions.filter(
      (region) => region.land === land && region.fields.some((at) => beside.includes(at)),
    );
  });
  // A rainbow beside a half counts too, unless a landscape it joins has it already.
  const rainbows = covered.map((spot) =>
    around(shell, spot).filter((at) => shell.spots[at] === 'rainbow'),
  );
  const part = (halves: readonly number[]) => {
    const regions = new Set(halves.flatMap((half) => joined[half]!));
    const fresh = new Set(halves.flatMap((half) => rainbows[half]!));
    for (const { fields } of regions) for (const at of fields) fresh.delete(at);
    return {
      regions,
      fields: halves.length + fresh.size,
      houses: halves.reduce((sum, half) => sum + tile.halves[half]!.houses, 0),
    };
  };
  const [one, two] = tile.halves;
  const parts = one.land === two.land ? [part([0, 1])] : [part([0]), part([1])];
  return parts.reduce((sum, part) => {
    let { fields, houses } = part;
    let before = 0;
    for (const region of part.regions) {
      fields += region.fields.length;
      houses += region.houses;
      before += animalsOf(region);
    }
    return sum + fields * houses - before;
  }, 0);
}

// ---- Wishes ------------------------------------------------------------------------------------------

/** Something a land can have besides animals. */
export type Wish =
  /** One landscape with at least so many fields. */
  | { readonly kind: 'big'; readonly land: Land; readonly fields: number }
  /** One landscape from the left edge of the shell to the right one. */
  | { readonly kind: 'river'; readonly land: Land }
  /** No free spot is left. */
  | { readonly kind: 'full' };
export const WISH_PRIZE = 10;

/** The fields of a landscape that reaches from the left edge to the right one. */
export function riverOf(shell: Shell, land: Land): readonly number[] {
  const { cols } = shell;
  return (
    regionsOf(shell).find(
      (region) =>
        region.land === land &&
        region.fields.some((at) => at % cols === 0) &&
        region.fields.some((at) => at % cols === cols - 1),
    )?.fields ?? []
  );
}
/** Where a river that was wished for falls over the edges of the shell. */
export const fallsOf = (shell: Shell, wishes: readonly Wish[]): readonly number[] =>
  wishes
    .flatMap((wish) => (wish.kind === 'river' ? riverOf(shell, wish.land) : []))
    .filter((at) => isField(shell.spots[at]!) && (at + 1) % shell.cols < 2);
export function hasWish(shell: Shell, wish: Wish): boolean {
  switch (wish.kind) {
    case 'big':
      return regionsOf(shell).some(
        ({ land, fields }) => land === wish.land && fields.length >= wish.fields,
      );
    case 'river':
      return riverOf(shell, wish.land).length > 0;
    case 'full':
      return !shell.spots.includes(null);
  }
}
/** What a land brings: its animals, and the prize for every wish that came true. */
export const worthOf = (shell: Shell, wishes: readonly Wish[]): number =>
  animalsOn(shell) + wishes.filter((wish) => hasWish(shell, wish)).length * WISH_PRIZE;

// ---- Tiles from the sea -----------------------------------------------------------------------------

/** What drifts by on a level. */
export interface Sea {
  readonly lands: readonly Land[];
  /** How likely a half has 0, 1, 2 or 3 houses. Never both halves have some. */
  readonly houses: readonly number[];
  /** How often both halves are the same landscape. */
  readonly twins: number;
}
/** The same landscape must not come all the time, so tiles are drawn from a bag that empties. */
export function tilesFrom(sea: Sea, count: number, random: Random): readonly Tile[] {
  let bag: Land[] = [];
  const draw = (not?: Land): Land => {
    if (!bag.length) bag = sea.lands.flatMap((land) => [land, land]);
    const left = bag.filter((land) => land !== not);
    const land = pick(random, left.length ? left : sea.lands.filter((one) => one !== not));
    const at = bag.indexOf(land);
    if (at >= 0) bag.splice(at, 1);
    return land;
  };
  const housesOf = (): number => {
    let roll = random() * sea.houses.reduce((a, b) => a + b, 0);
    return Math.max(
      0,
      sea.houses.findIndex((share) => (roll -= share) < 0),
    );
  };
  return Array.from({ length: count }, (_, id) => {
    const first = draw();
    const second = random() < sea.twins ? first : draw(first);
    const houses = housesOf();
    const one: Field = { land: first, houses };
    const two: Field = { land: second, houses: 0 };
    return { id, halves: random() < 0.5 ? [one, two] : [two, one] };
  });
}
