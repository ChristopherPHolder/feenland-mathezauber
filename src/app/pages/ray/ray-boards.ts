import { pick, shuffle } from '../../core/random';
import { ANIMAL_COUNT } from './ray-animals';
import {
  allAwake,
  awake,
  type Board,
  type BoardKind,
  bounce,
  type Cell,
  cellKey,
  fewest,
  flip,
  type Glass,
  type Mirror,
  type Prism,
  rightShare,
  type Setting,
  settingOf,
  settings,
  type Statue,
  STEP,
  type Sun,
  type Tilt,
  type Tint,
  type Trace,
  trace,
  type Way,
} from './ray-optics';

/** What a hall of the palace is like; a new one is made up for every round. */
export interface Plan {
  readonly kind: BoardKind;
  readonly cols: number;
  readonly rows: number;
  /** The mirrors the light really meets, of all the windows together. */
  readonly mirrors: number;
  /** So many of them are crystal panes, which send light both ways. */
  readonly halves?: number;
  /** Mirrors or stands that nobody needs. */
  readonly spare?: number;
  readonly suns?: number;
  readonly pillars?: number;
  readonly crystals?: number;
  readonly bats?: number;
  /** Coloured glass on the way, and where it only gets in the way. */
  readonly glasses?: number;
  readonly wrongGlasses?: number;
  /** So many pairs of mirrors hang on a chain and turn together, and so many mirrors slide. */
  readonly twins?: number;
  readonly rails?: number;
  /** Prisms on the way, and how many of their three colours have an animal that waits for them. */
  readonly prisms?: number;
  readonly fans?: number;
  /** So many stones there are to make shade with. */
  readonly stones?: number;
  /** So many windows there are to choose from. */
  readonly gates?: number;
  /** When guessing: so many animals the light does not reach. */
  readonly others?: number;
  readonly open?: boolean;
  /** Of all the ways the mirrors can stand, at most this share may be right. */
  readonly luck?: number;
}
const TINTS: readonly Tint[] = ['red', 'blue', 'green'];
const TILTS: readonly Tilt[] = ['/', '\\'];
/** So many times it is tried before the palace says it cannot be built. */
const TRIES = 4000;

interface Draft {
  readonly suns: Sun[];
  readonly mirrors: Mirror[];
  readonly prisms: Prism[];
  readonly ends: Cell[];
  /** What stands somewhere, and where light only passes. */
  readonly full: Set<string>;
  readonly lit: Map<string, Cell>;
}

/** Lets light in at a window and leads it on until everything has its place; null if there is no room. */
function lead(plan: Plan, random: () => number): Draft | null {
  const { cols, rows } = plan;
  const draft: Draft = {
    suns: [],
    mirrors: [],
    prisms: [],
    ends: [],
    full: new Set(),
    lit: new Map(),
  };
  const suns = plan.suns ?? 1;
  let halves = plan.halves ?? 0;
  let prisms = plan.prisms ?? 0;
  /** Light nobody waits for: it goes on to the wall, and nothing is put in its way. */
  const pass = (from: Cell, way: Way): boolean => {
    const [dx, dy] = STEP[way];
    for (
      let at = { x: from.x + dx, y: from.y + dy };
      at.x >= 0 && at.y >= 0 && at.x < cols && at.y < rows && !draft.full.has(cellKey(at));
      at = { x: at.x + dx, y: at.y + dy }
    )
      // prettier-ignore
      draft.lit.set(cellKey(at), at);
    return true;
  };
  const follow = (first: Cell, way: Way, left: number, entry: boolean): boolean => {
    const [dx, dy] = STEP[way];
    const line: Cell[] = [];
    let at = entry ? first : { x: first.x + dx, y: first.y + dy };
    while (at.x >= 0 && at.y >= 0 && at.x < cols && at.y < rows && !draft.full.has(cellKey(at))) {
      line.push(at);
      at = { x: at.x + dx, y: at.y + dy };
    }
    const free = line.flatMap((cell, n) => (draft.lit.has(cellKey(cell)) || (entry && !n) ? [] : [n])); // prettier-ignore
    if (!free.length) return false;
    const stop = pick(random, free);
    const cell = line[stop]!;
    draft.full.add(cellKey(cell));
    for (const one of line.slice(0, stop)) draft.lit.set(cellKey(one), one);
    // The light has been round a corner before it comes to a prism.
    if (prisms > 0 && !entry && (left <= 1 || random() < 0.5)) {
      prisms--;
      const prism: Prism = { ...cell, way, tints: shuffle(random, TINTS) as [Tint, Tint, Tint] };
      draft.prisms.push(prism);
      const fans = shuffle(random, [3, 0, 1]);
      const used = plan.fans ?? 3;
      const shares = [0, 0, 0];
      for (let n = 0; n < left; n++) shares[Math.floor(random() * used)]!++;
      return fans.every((by, n) => {
        const next = ((way + by) % 4) as Way;
        return n < used ? follow(cell, next, shares[n]!, false) : pass(cell, next);
      });
    }
    if (!left) {
      draft.ends.push(cell);
      return true;
    }
    const tilt = pick(random, TILTS);
    const half = halves > 0 && (left <= halves || random() < 0.5);
    if (half) halves--;
    draft.mirrors.push({ ...cell, tilt, half });
    const rest = left - 1;
    const aside = half ? Math.floor(random() * (rest + 1)) : 0;
    return (
      follow(cell, bounce(way, tilt), rest - aside, false) &&
      (!half || follow(cell, way, aside, false))
    );
  };
  for (let n = 0; n < suns; n++) {
    const way = pick(random, [0, 1, 2, 3] as const);
    const across = way % 2 ? cols : rows;
    const place = Math.floor(random() * across);
    const sun: Sun =
      way % 2
        ? { x: place, y: way === 1 ? 0 : rows - 1, way }
        : { x: way === 0 ? 0 : cols - 1, y: place, way };
    if (draft.full.has(cellKey(sun)) || draft.suns.some((one) => one.x === sun.x && one.y === sun.y)) return null; // prettier-ignore
    draft.suns.push(sun);
    const share = Math.floor(plan.mirrors / suns) + (n < plan.mirrors % suns ? 1 : 0);
    if (!follow(sun, way, share, true)) return null;
  }
  return halves || prisms ? null : draft;
}

/** One hall: light can reach everybody, and hardly ever by chance. */
export function buildBoard(plan: Plan, random: () => number): Board {
  for (let n = 0; n < TRIES; n++) {
    const board = (plan.kind === 'shade' ? shade : plan.kind === 'gate' ? gate : attempt)(plan, random); // prettier-ignore
    if (board) return board;
  }
  throw new Error(`No hall for ${JSON.stringify(plan)}`);
}

function attempt(plan: Plan, random: () => number): Board | null {
  const draft = lead(plan, random);
  if (!draft) return null;
  const { cols, rows, kind, spare = 0, others = 0 } = plan;
  const { full, lit } = draft;
  const animals = shuffle(
    random,
    Array.from({ length: ANIMAL_COUNT }, (_, n) => n + 1),
  );
  const mirrors = joined(plan, draft, random);
  if (!mirrors) return null;
  const passed = shuffle(random, [...lit.values()].filter((cell) => !full.has(cellKey(cell)))); // prettier-ignore
  const crystals = passed.splice(0, plan.crystals ?? 0);
  const glasses: Glass[] = passed.splice(0, plan.glasses ?? 0).map((cell) => ({ ...cell, tint: pick(random, TINTS) })); // prettier-ignore
  if (crystals.length < (plan.crystals ?? 0) || glasses.length < (plan.glasses ?? 0)) return null;
  for (const cell of [...crystals, ...glasses]) full.add(cellKey(cell));
  const statue = (cell: Cell, tint: Tint | null = null): Statue => ({ ...cell, animal: animals.pop()!, tint }); // prettier-ignore

  let board: Board = {
    kind,
    cols,
    rows,
    suns: draft.suns,
    mirrors,
    ...(draft.prisms.length ? { prisms: draft.prisms } : {}),
    pillars: [],
    glasses,
    crystals,
    statues: draft.ends.map((cell) => statue(cell)),
    bats: [],
    stands: [],
    hand: 0,
    open: plan.open ?? false,
  };
  const right: Setting = { tilts: board.mirrors.map(({ tilt }) => tilt), put: [] };
  // The animals wait for the light that comes to them.
  if (glasses.length || draft.prisms.length) {
    const { statues } = trace(board, right);
    const tints = board.statues.map((_, n) => statues.filter((hit) => hit.n === n).map(({ light }) => light)); // prettier-ignore
    if (tints.some((all) => all.length !== 1) || (glasses.length && tints.every(([light]) => light === 'sun'))) return null; // prettier-ignore
    board = { ...board, statues: board.statues.map((one, n) => ({ ...one, tint: tints[n]![0] === 'sun' ? null : (tints[n]![0] as Tint) })) }; // prettier-ignore
    if (glasses.length > 1 && new Set(board.statues.map(({ tint }) => tint)).size < 2) return null;
  }

  // Where light goes when a mirror stands the other way round: there it can go wrong.
  const wrong = new Map<string, Cell>();
  for (const setting of settings({ ...board, kind: 'turn' }))
    for (const leg of trace(board, setting).legs) {
      const [dx, dy] = STEP[leg.way];
      for (
        let at = { x: leg.from.x + dx, y: leg.from.y + dy };
        at.x !== leg.to.x || at.y !== leg.to.y;
        at = { x: at.x + dx, y: at.y + dy }
      )
        // prettier-ignore
        wrong.set(cellKey(at), at);
    }
  const free = () => shuffle(random, [...wrong.values()].filter((cell) => !full.has(cellKey(cell)) && !lit.has(cellKey(cell)))); // prettier-ignore
  const take = (count: number): readonly Cell[] | null => {
    const cells = free().slice(0, count);
    for (const cell of cells) full.add(cellKey(cell));
    return cells.length < count ? null : cells;
  };
  const bats = take(plan.bats ?? 0);
  const rest = take(others);
  const wrongGlasses = take(plan.wrongGlasses ?? 0);
  const pillars = take(plan.pillars ?? 0);
  const more = take(spare);
  if (!bats || !rest || !wrongGlasses || !pillars || !more) return null;
  const used = glasses.map(({ tint }) => tint);
  board = {
    ...board,
    bats,
    pillars,
    statues: [...board.statues, ...rest.map((cell) => statue(cell))],
    glasses: [...glasses, ...wrongGlasses.map((cell) => ({ ...cell, tint: pick(random, TINTS.filter((tint) => !used.includes(tint)).concat(used)) }))], // prettier-ignore
    mirrors: kind === 'set' ? board.mirrors : [...board.mirrors, ...more.map((cell) => ({ ...cell, tilt: pick(random, TILTS), half: false }))], // prettier-ignore
  };

  if (kind === 'guess') {
    const light = trace(board, { tilts: board.mirrors.map(({ tilt }) => tilt), put: [] });
    return awake(board, light).filter(Boolean).length === 1 ? board : null;
  }
  if (kind === 'set') {
    const [own, stays] = [board.mirrors.filter(({ half }) => !half), board.mirrors.filter(({ half }) => half)]; // prettier-ignore
    board = {
      ...board,
      mirrors: stays,
      stands: shuffle(
        random,
        [...own, ...more].map(({ x, y }) => ({ x, y })),
      ),
      hand: own.length,
    };
    if (allAwake(board, trace(board, { tilts: stays.map(({ tilt }) => tilt), put: board.stands.map(() => null) }))) return null; // prettier-ignore
    // Every mirror in the hand is needed.
    if (fewest(board) < board.hand) return null;
    return rightShare(board) <= (plan.luck ?? 0.1) ? board : null;
  }
  // The mirrors are out of order: at least two of those that matter have to be turned.
  const share = rightShare(board);
  if (!share || share > (plan.luck ?? 0.3)) return null;
  board = { ...board, mirrors: muddled(board.mirrors, plan.mirrors, random) };
  return allAwake(board, trace(board, settingOf(board))) ? null : board;
}

/** Some mirrors get a chain between them, and some a rail; null if there is no room for that. */
function joined(
  plan: Plan,
  { mirrors, full }: Draft,
  random: () => number,
): readonly Mirror[] | null {
  // prettier-ignore
  const { twins = 0, rails = 0, cols, rows } = plan;
  const all: Mirror[] = [...mirrors];
  if (!twins && !rails) return all;
  const order = shuffle(random, all.map((_, n) => n).filter((n) => !all[n]!.half)); // prettier-ignore
  if (order.length < twins * 2 + rails) return null;
  for (let twin = 0; twin < twins; twin++)
    for (const n of order.splice(0, 2)) all[n] = { ...all[n]!, twin };
  for (const n of order.splice(0, rails)) {
    const { x, y } = all[n]!;
    const free = (cell: Cell) => cell.x >= 0 && cell.y >= 0 && cell.x < cols && cell.y < rows && ((cell.x === x && cell.y === y) || !full.has(cellKey(cell))); // prettier-ignore
    const runs = [[1, 0], [0, 1]].flatMap(([dx, dy]) => [-2, -1, 0].map((from) => [0, 1, 2].map((k) => ({ x: x + dx! * (from + k), y: y + dy! * (from + k) })))).filter((run) => run.every(free)); // prettier-ignore
    if (!runs.length) return null;
    const rail = pick(random, runs);
    for (const cell of rail) full.add(cellKey(cell));
    all[n] = { ...all[n]!, rail };
  }
  return all;
}
/** The mirrors out of order: at least two things that matter have to be moved. */
function muddled(
  mirrors: readonly Mirror[],
  used: number,
  random: () => number,
): readonly Mirror[] {
  // prettier-ignore
  const units = new Map<string, number[]>();
  mirrors.slice(0, used).forEach(({ twin }, n) => {
    const key = twin === undefined ? `one ${n}` : `twin ${twin}`;
    units.set(key, [...(units.get(key) ?? []), n]);
  });
  const least = Math.min(units.size, 2);
  const moved = new Set(shuffle(random, [...units.values()]).slice(0, least + Math.floor(random() * (units.size - least + 1))).flat()); // prettier-ignore
  return mirrors.map((mirror, n) => {
    if (!moved.has(n)) return mirror;
    const { rail, tilt, x, y } = mirror;
    if (!rail) return { ...mirror, tilt: flip(tilt) };
    return {
      ...mirror,
      ...pick(
        random,
        rail.filter((cell) => cell.x !== x || cell.y !== y),
      ),
    };
  });
}

const cellsOf = (cols: number, rows: number): Cell[] =>
  Array.from({ length: cols * rows }, (_, n) => ({ x: n % cols, y: Math.floor(n / cols) }));
/** Every place where a window could be. */
const windowsOf = (cols: number, rows: number): Sun[] => [
  ...Array.from({ length: rows }, (_, y): Sun[] => [{ x: 0, y, way: 0 }, { x: cols - 1, y, way: 2 }]).flat(), // prettier-ignore
  ...Array.from({ length: cols }, (_, x): Sun[] => [{ x, y: 0, way: 1 }, { x, y: rows - 1, way: 3 }]).flat(), // prettier-ignore
];
/** Two gates beside each other, or round a corner, would stand in each other's way. */
const apart = (a: Sun, b: Sun) =>
  a.way === b.way
    ? Math.abs(a.x - b.x) + Math.abs(a.y - b.y) > 1
    : Math.abs(a.x - b.x) + Math.abs(a.y - b.y) > 0;
/** The first so many windows that leave each other room. */
function spread(all: readonly Sun[], count: number, start: readonly Sun[] = []): readonly Sun[] {
  const suns = [...start];
  for (const sun of all)
    if (suns.length < count && suns.every((one) => apart(one, sun))) suns.push(sun);
  return suns;
}
const EMPTY = { mirrors: [], pillars: [], glasses: [], crystals: [], statues: [], bats: [], stands: [], hand: 0, open: false } as const; // prettier-ignore
const herd = (random: () => number) =>
  shuffle(
    random,
    Array.from({ length: ANIMAL_COUNT }, (_, n) => n + 1),
  );
/** The cells between the two ends of a piece of light. */
const between = ({ from, to, way }: Trace['legs'][number]): readonly Cell[] => {
  const [dx, dy] = STEP[way];
  const long = Math.abs(to.x - from.x) + Math.abs(to.y - from.y);
  return Array.from({ length: long - 1 }, (_, n) => ({ x: from.x + dx * (n + 1), y: from.y + dy * (n + 1) })); // prettier-ignore
};

/** Light falls on the bats, and stones have to give them shade, but not to the animals. */
function shade(plan: Plan, random: () => number): Board | null {
  const { cols, rows, suns: count = 2, bats: batCount = 1, stones = 1, spare = 1, mirrors: bends, luck = 0.34 } = plan; // prettier-ignore
  const suns = spread(shuffle(random, windowsOf(cols, rows)), count);
  if (suns.length < count) return null;
  const cells = shuffle(random, cellsOf(cols, rows));
  const mirrors: Mirror[] = cells.splice(0, bends).map((cell) => ({ ...cell, tilt: pick(random, TILTS), half: false })); // prettier-ignore
  const empty: Board = { ...EMPTY, kind: 'shade', cols, rows, suns, mirrors };
  // Every beam ends at somebody, and nobody sits in the way of another one.
  const ways = suns.map((sun) => trace({ ...empty, suns: [sun] }, settingOf(empty)).legs.flatMap(between)); // prettier-ignore
  if (ways.some((way) => way.length < 3)) return null;
  const ends = ways.map((way) => 1 + Math.floor(random() * (way.length - 1)));
  const bodies = ways.map((way, n) => way[ends[n]!]!);
  const lit = ways.map((way, n) => way.slice(0, ends[n]));
  const taken = new Set([...bodies, ...mirrors].map(cellKey));
  if (taken.size < bodies.length + mirrors.length || lit.flat().some((cell) => taken.has(cellKey(cell)))) return null; // prettier-ignore
  const animals = herd(random);
  const board: Board = {
    ...empty,
    bats: bodies.slice(0, batCount),
    statues: bodies
      .slice(batCount)
      .map((cell) => ({ ...cell, animal: animals.pop()!, tint: null })),
    hand: stones,
    open: plan.open ?? false,
  };
  if (mirrors.length && !trace(board, settingOf(board)).legs.some(({ turns }) => turns))
    return null;
  const places = new Map(lit.flat().map((cell) => [cellKey(cell), cell]));
  const stands = shuffle(random, [...places.values()]).slice(0, stones + spare);
  if (stands.length < stones + spare) return null;
  // A stone in the light of an animal is one of the ways to be wrong.
  const wrong = lit.slice(batCount).flat().map(cellKey);
  if (!stands.some((cell) => wrong.includes(cellKey(cell)))) return null;
  const all = { ...board, stands };
  return fewest(all) === stones && rightShare(all) <= luck ? all : null;
}

/** One of the windows has to be opened. Light goes back the way it came, so the animal knows which. */
function gate(plan: Plan, random: () => number): Board | null {
  const { cols, rows, mirrors: bends, spare = 0, gates = 3 } = plan;
  const cells = shuffle(random, cellsOf(cols, rows));
  const take = (count = 0) => cells.splice(0, count);
  const mirrors: Mirror[] = take(bends + spare).map((cell, n) => ({ ...cell, tilt: pick(random, TILTS), half: n < (plan.halves ?? 0) })); // prettier-ignore
  const animals = herd(random);
  const board: Board = {
    ...EMPTY,
    kind: 'gate',
    cols,
    rows,
    suns: shuffle(random, windowsOf(cols, rows)),
    mirrors,
    statues: take(1 + (plan.halves ?? 0)).map((cell) => ({ ...cell, animal: animals.pop()!, tint: null })), // prettier-ignore
    pillars: take(plan.pillars),
    crystals: take(plan.crystals),
    bats: take(plan.bats),
  };
  // What each of the windows would do, alone.
  const tries = board.suns.map((sun, n) => ({ sun, light: trace(board, { ...settingOf(board), gate: n }) })); // prettier-ignore
  const turnsOf = ({ legs }: Trace) => legs.filter(({ meets }) => meets === 'mirror').length;
  const right = tries.find(({ light }) => allAwake(board, light) && turnsOf(light) === bends);
  if (!right) return null;
  const wrong = tries.filter(({ light }) => !allAwake(board, light) && turnsOf(light) > 0);
  // Light that nearly does it is the best temptation: it wakes the bat, or misses a crystal.
  const near = ({ light }: (typeof tries)[number]) => light.statues.length + light.bats.length;
  const chosen = spread([...wrong].sort((a, b) => near(b) - near(a)).map(({ sun }) => sun), gates, [right.sun]); // prettier-ignore
  if (chosen.length < gates) return null;
  if (board.bats.length && !tries.some(({ sun, light }) => chosen.includes(sun) && light.bats.length)) return null; // prettier-ignore
  return { ...board, suns: shuffle(random, chosen) };
}
