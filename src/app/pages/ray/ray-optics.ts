/**
 * How light goes through the palace: straight on, round the corner at a mirror, both ways at a
 * crystal pane, tinted by coloured glass, apart into colours at a prism, and never through stone.
 */
export interface Cell {
  readonly x: number;
  readonly y: number;
}
/** To the right, down, to the left, up. */
export type Way = 0 | 1 | 2 | 3;
export const STEP: Readonly<Record<Way, readonly [number, number]>> = {
  0: [1, 0],
  1: [0, 1],
  2: [-1, 0],
  3: [0, -1],
};
/** A mirror stands like `/` or like `\`. */
export type Tilt = '/' | '\\';
export const flip = (tilt: Tilt): Tilt => (tilt === '/' ? '\\' : '/');
/** Where light goes on from a mirror. */
export const bounce = (way: Way, tilt: Tilt): Way =>
  (tilt === '/' ? ([3, 2, 1, 0] as const) : ([1, 0, 3, 2] as const))[way];

/** What colour light has: sunlight is `sun`; behind coloured glass only one colour is left. */
export type Tint = 'red' | 'blue' | 'green';
export type Light = 'sun' | Tint;

export interface Mirror extends Cell {
  /** How it stands at first. */
  readonly tilt: Tilt;
  /** A crystal pane: half of the light goes round the corner, the other half straight on. */
  readonly half: boolean;
  /** Mirrors with the same number are joined by a chain: they turn together. */
  readonly twin?: number;
  /** It never turns, but slides along these places, one after the other; it starts on `(x, y)`. */
  readonly rail?: readonly Cell[];
}
/** Sunlight that comes in at its clear side leaves by the other three, each in a colour of its own. */
export interface Prism extends Cell {
  /** Where light has to be going to get in. */
  readonly way: Way;
  /** The colours to the left of that, straight on, and to the right. */
  readonly tints: readonly [Tint, Tint, Tint];
}
/** Where a prism sends its colours. */
export const fanOf = ({
  way,
  tints,
}: Prism): readonly { readonly way: Way; readonly light: Tint }[] =>
  tints.map((light, n) => ({ way: ((way + 3 + n) % 4) as Way, light }));
export interface Statue extends Cell {
  /** Which animal, by the number of its level. */
  readonly animal: number;
  /** It only wakes up in light of this colour. */
  readonly tint: Tint | null;
}
export interface Sun extends Cell {
  readonly way: Way;
}
export interface Glass extends Cell {
  readonly tint: Tint;
}
/**
 * Turn the mirrors; say which animal the light reaches; put the mirrors up yourself; put stones in
 * the light, for some shade; or choose the window that the light has to come in at.
 */
export type BoardKind = 'turn' | 'guess' | 'set' | 'shade' | 'gate';
export interface Board {
  readonly kind: BoardKind;
  readonly cols: number;
  readonly rows: number;
  /** Where sunlight comes in, and where it is going. */
  readonly suns: readonly Sun[];
  readonly mirrors: readonly Mirror[];
  readonly pillars: readonly Cell[];
  readonly glasses: readonly Glass[];
  /** Light has to go through every one of them. */
  readonly crystals: readonly Cell[];
  readonly statues: readonly Statue[];
  /** Bats that want to sleep: no light may touch them. */
  readonly bats: readonly Cell[];
  readonly prisms?: readonly Prism[];
  /** Places where a mirror (or a stone) can be put, and how many there are for them. */
  readonly stands: readonly Cell[];
  readonly hand: number;
  /** The shutter is open from the start. */
  readonly open: boolean;
}
/** What stands on a stand. */
export type Put = Tilt | 'stone' | null;
/** How the mirrors stand now: those of the palace, and those on the stands. */
export interface Setting {
  readonly tilts: readonly Tilt[];
  readonly put: readonly Put[];
  /** For every mirror, on which place of its rail it is. */
  readonly slid?: readonly number[];
  /** Where a window has to be chosen: the one that is open. */
  readonly gate?: number | null;
}
const same = (a: Cell) => (b: Cell) => a.x === b.x && a.y === b.y;
const startOf = (mirror: Mirror): number => mirror.rail?.findIndex(same(mirror)) ?? 0;
export const settingOf = (board: Board): Setting => ({
  tilts: board.mirrors.map(({ tilt }) => tilt),
  put: board.stands.map(() => null),
  slid: board.mirrors.map(startOf),
  gate: null,
});
/** Where every mirror stands now. */
export const mirrorCells = (board: Board, { slid }: Setting): readonly Cell[] =>
  board.mirrors.map((mirror, n) => mirror.rail?.[slid?.[n] ?? startOf(mirror)] ?? mirror);

/** One straight piece of light, from the middle of a cell (or the edge of the palace) to another. */
export interface Leg {
  readonly from: Cell;
  readonly to: Cell;
  readonly way: Way;
  readonly light: Light;
  /** How far light has already come when it starts here, in cells. */
  readonly start: number;
  /** How many mirrors it has met before. */
  readonly turns: number;
  /** What it meets at its end. */
  readonly meets: 'mirror' | 'glass' | 'prism' | 'statue' | 'bat' | 'stone' | 'wall';
}
export interface Hit {
  readonly n: number;
  readonly light: Light;
  /** How far light has come when it gets there. */
  readonly far: number;
}
export interface Trace {
  readonly legs: readonly Leg[];
  readonly statues: readonly Hit[];
  readonly bats: readonly Hit[];
  readonly crystals: readonly Hit[];
}
export const cellKey = ({ x, y }: Cell): string => `${x} ${y}`;

/** Follows the light from every window to where it ends. */
export function trace(board: Board, setting: Setting): Trace {
  const { tilts, put, gate = null } = setting;
  const cells = mirrorCells(board, setting);
  const suns = board.kind === 'gate' ? board.suns.filter((_, n) => n === gate) : board.suns;
  const legs: Leg[] = [];
  const statues: Hit[] = [];
  const bats: Hit[] = [];
  const crystals: Hit[] = [];
  const seen = new Set<string>();
  const outside = ({ x, y }: Cell) => x < 0 || y < 0 || x >= board.cols || y >= board.rows;
  const hit = (into: Hit[], n: number, light: Light, far: number) => {
    if (!into.some((one) => one.n === n && one.light === light)) into.push({ n, light, far });
  };
  type Ray = { from: Cell; way: Way; light: Light; start: number; turns: number };
  const open: Ray[] = suns.map(({ x, y, way }) => {
    const [dx, dy] = STEP[way];
    return { from: { x: x - dx, y: y - dy }, way, light: 'sun', start: 0, turns: 0 };
  });
  while (open.length) {
    const ray = open.shift()!;
    const { from, way, light, start, turns } = ray;
    const key = [from.x, from.y, way, light].join(' ');
    // Light that goes round in a circle has nothing new to show.
    if (seen.has(key)) continue;
    seen.add(key);
    const [dx, dy] = STEP[way];
    let at: Cell = from;
    let long = 0;
    let meets: Leg['meets'] | null = null;
    while (!meets) {
      at = { x: at.x + dx, y: at.y + dy };
      long++;
      const here = same(at);
      const far = start + long;
      if (outside(at)) {
        // It stops at the wall, half a cell further.
        meets = 'wall';
        break;
      }
      const statue = board.statues.findIndex(here);
      const bat = board.bats.findIndex(here);
      const crystal = board.crystals.findIndex(here);
      const glass = board.glasses.find(here);
      const mirror = cells.findIndex(here);
      const prism = board.prisms?.find(here);
      const stand = board.stands.findIndex(here);
      const tilt = mirror >= 0 ? tilts[mirror]! : stand >= 0 ? put[stand]! : null;
      if (crystal >= 0) hit(crystals, crystal, light, far);
      if (statue >= 0) {
        hit(statues, statue, light, far);
        meets = 'statue';
      } else if (bat >= 0) {
        hit(bats, bat, light, far);
        meets = 'bat';
      } else if (tilt === 'stone' || board.pillars.some(here)) meets = 'stone';
      else if (prism) {
        // Light of one colour has only that colour in it.
        meets = way === prism.way ? 'prism' : 'stone';
        if (meets === 'prism')
          for (const one of fanOf(prism))
            if (light === 'sun' || light === one.light)
              open.push({ from: at, ...one, start: far, turns });
      } else if (glass) {
        meets = 'glass';
        // One colour of glass after another lets nothing through.
        if (light === 'sun' || light === glass.tint)
          open.push({ from: at, way, light: glass.tint, start: far, turns });
      } else if (tilt) {
        meets = 'mirror';
        open.push({ from: at, way: bounce(way, tilt), light, start: far, turns: turns + 1 });
        if (board.mirrors[mirror]?.half)
          open.push({ from: at, way, light, start: far, turns: turns + 1 });
      }
    }
    legs.push({ from, to: at, way, light, start, turns, meets });
  }
  return { legs, statues, bats, crystals };
}

/** An animal wakes up in the light it waits for; without a colour, in any. */
export const wakes = ({ tint }: Statue, light: Light): boolean => !tint || tint === light;
export const awake = (board: Board, { statues }: Trace): readonly boolean[] =>
  board.statues.map((statue, n) => statues.some((hit) => hit.n === n && wakes(statue, hit.light)));
/** All the animals are awake, all the crystals shine, and the bats still sleep. */
export function allAwake(board: Board, light: Trace): boolean {
  const lit = awake(board, light);
  return (
    (board.kind === 'guess' ? lit.some(Boolean) : lit.every(Boolean)) &&
    !light.bats.length &&
    board.crystals.every((_, n) => light.crystals.some((hit) => hit.n === n))
  );
}
/** Which mirrors go together: those on one chain, and every other one by itself. */
const chainsOf = (mirrors: readonly Mirror[]): readonly (readonly number[])[] => {
  const all = new Map<string, number[]>();
  mirrors.forEach(({ twin, rail }, n) => {
    if (rail) return;
    const key = twin === undefined ? `one ${n}` : `twin ${twin}`;
    all.set(key, [...(all.get(key) ?? []), n]);
  });
  return [...all.values()];
};
/** Mirrors that a child can turn or slide. */
export const mirrorsMove = ({ kind }: Board): boolean => kind === 'turn' || kind === 'set';
/** Every way a child can leave the hall. */
export function* settings(board: Board): Generator<Setting> {
  const { mirrors, stands, hand, kind, suns } = board;
  const { tilts: first, slid: start } = settingOf(board) as Required<Setting>;
  if (kind === 'gate') {
    for (let gate = 0; gate < suns.length; gate++)
      yield { tilts: first, slid: start, put: [], gate };
    return;
  }
  const things: readonly Put[] = kind === 'shade' ? [null, 'stone'] : [null, '/', '\\'];
  const ways = things.length;
  const chains = mirrorsMove(board) ? chainsOf(mirrors) : [];
  const rails = mirrorsMove(board) ? mirrors.flatMap(({ rail }, n) => (rail ? [{ n, long: rail.length }] : [])) : []; // prettier-ignore
  const slides = rails.reduce((all, { long }) => all * long, 1);
  for (let bits = 0; bits < 2 ** chains.length; bits++) {
    const tilts = [...first];
    chains.forEach((chain, k) => {
      if (bits & (2 ** k)) for (const n of chain) tilts[n] = flip(tilts[n]!);
    });
    for (let slide = 0; slide < slides; slide++) {
      const slid = [...start];
      let rest = slide;
      for (const { n, long } of rails) {
        slid[n] = rest % long;
        rest = Math.floor(rest / long);
      }
      for (let all = 0; all < ways ** stands.length; all++) {
        const put = stands.map((_, n) => things[Math.floor(all / ways ** n) % ways] ?? null);
        if (put.filter(Boolean).length <= hand) yield { tilts, slid, put, gate: null };
      }
    }
  }
}
/** Which share of all the ways wakes everybody. */
export function rightShare(board: Board): number {
  let [right, all] = [0, 0];
  for (const setting of settings(board)) {
    all++;
    if (allAwake(board, trace(board, setting))) right++;
  }
  return right / all;
}
/** With how many mirrors out of the hand it works at best. */
export function fewest(board: Board): number {
  let least = Infinity;
  for (const setting of settings(board))
    if (allAwake(board, trace(board, setting)))
      least = Math.min(least, setting.put.filter(Boolean).length);
  return least;
}
export function solve(board: Board): Setting | null {
  for (const setting of settings(board)) if (allAwake(board, trace(board, setting))) return setting;
  return null;
}
