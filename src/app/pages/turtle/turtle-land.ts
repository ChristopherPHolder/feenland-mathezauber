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
/** Nothing yet, a stone where nothing can grow, or a field. */
export type Spot = Field | 'stone' | null;
export interface Shell {
  readonly cols: number;
  readonly rows: number;
  readonly spots: readonly Spot[];
}

/** Which way the second half lies from the first one: right, down, left, up. */
export type Turn = 0 | 1 | 2 | 3;
/** Where a tile lies: the spot of its first half, and which way it is turned. */
export interface Place {
  readonly at: number;
  readonly turn: Turn;
}

export const isField = (spot: Spot): spot is Field => spot !== null && spot !== 'stone';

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
export function lay(shell: Shell, tile: Tile, place: Place): Shell {
  const covered = coveredBy(shell, place);
  if (!covered) return shell;
  const spots = [...shell.spots];
  covered.forEach((spot, half) => (spots[spot] = tile.halves[half]!));
  return { ...shell, spots };
}

// ---- What it is worth ------------------------------------------------------------------------------

/** Fields of one landscape that hang together. From every house one animal moves to each field. */
export interface Region {
  readonly land: Land;
  readonly fields: readonly number[];
  readonly houses: number;
}
export const animalsOf = ({ fields, houses }: Region): number => fields.length * houses;

export function regionsOf(shell: Shell): readonly Region[] {
  const seen = new Set<number>();
  const regions: Region[] = [];
  shell.spots.forEach((spot, start) => {
    if (!isField(spot) || seen.has(start)) return;
    const fields: number[] = [];
    const open = [start];
    seen.add(start);
    let houses = 0;
    for (let at = open.pop(); at !== undefined; at = open.pop()) {
      fields.push(at);
      houses += (shell.spots[at] as Field).houses;
      for (const next of around(shell, at)) {
        const other = shell.spots[next]!;
        if (seen.has(next) || !isField(other) || other.land !== spot.land) continue;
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
  tile: Tile,
  covered: readonly [number, number],
): number {
  const joined = covered.map((spot, half) => {
    const beside = around(shell, spot);
    const { land } = tile.halves[half]!;
    return regions.filter(
      (region) => region.land === land && region.fields.some((at) => beside.includes(at)),
    );
  });
  const [one, two] = tile.halves;
  const parts =
    one.land === two.land
      ? [{ regions: new Set(joined.flat()), fields: 2, houses: one.houses + two.houses }]
      : tile.halves.map(({ houses }, half) => ({
          regions: new Set(joined[half]),
          fields: 1,
          houses,
        }));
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
  /** So many landscapes with a house in them. */
  | { readonly kind: 'homes'; readonly count: number }
  /** No free spot is left. */
  | { readonly kind: 'full' };
export const WISH_PRIZE = 10;

export function hasWish(shell: Shell, wish: Wish): boolean {
  switch (wish.kind) {
    case 'big':
      return regionsOf(shell).some(
        ({ land, fields }) => land === wish.land && fields.length >= wish.fields,
      );
    case 'homes':
      return regionsOf(shell).filter(({ houses }) => houses).length >= wish.count;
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
