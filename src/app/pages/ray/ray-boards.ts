import { pick, shuffle } from '../../core/random';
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
  rightShare,
  type Setting,
  settings,
  type Statue,
  STEP,
  type Sun,
  type Tilt,
  type Tint,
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
  readonly ends: Cell[];
  /** What stands somewhere, and where light only passes. */
  readonly full: Set<string>;
  readonly lit: Map<string, Cell>;
}

/** Lets light in at a window and leads it on until everything has its place; null if there is no room. */
function lead(plan: Plan, random: () => number): Draft | null {
  const { cols, rows } = plan;
  const draft: Draft = { suns: [], mirrors: [], ends: [], full: new Set(), lit: new Map() };
  const suns = plan.suns ?? 1;
  let halves = plan.halves ?? 0;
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
  return halves ? null : draft;
}

/** One hall: light can reach everybody, and hardly ever by chance. */
export function buildBoard(plan: Plan, random: () => number): Board {
  for (let n = 0; n < TRIES; n++) {
    const board = attempt(plan, random);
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
    Array.from({ length: 14 }, (_, n) => n + 1),
  );
  const passed = shuffle(random, [...lit.values()]);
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
    mirrors: draft.mirrors,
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
  if (glasses.length) {
    const { statues } = trace(board, right);
    const tints = board.statues.map((_, n) => statues.filter((hit) => hit.n === n).map(({ light }) => light)); // prettier-ignore
    if (tints.some((all) => all.length !== 1) || tints.every(([light]) => light === 'sun')) return null; // prettier-ignore
    board = { ...board, statues: board.statues.map((one, n) => ({ ...one, tint: tints[n]![0] === 'sun' ? null : (tints[n]![0] as Tint) })) }; // prettier-ignore
    if (glasses.length > 1 && new Set(board.statues.map(({ tint }) => tint)).size < 2) return null;
  }

  // Where light goes when a mirror stands the other way round: there it can go wrong.
  const wrong = new Map<string, Cell>();
  for (const setting of settings(board))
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
  const needs = Math.min(plan.mirrors, 2);
  const turned = shuffle(random, Array.from({ length: plan.mirrors }, (_, n) => n)).slice(0, needs + Math.floor(random() * (plan.mirrors - needs + 1))); // prettier-ignore
  board = { ...board, mirrors: board.mirrors.map((mirror, n) => (turned.includes(n) ? { ...mirror, tilt: flip(mirror.tilt) } : mirror)) }; // prettier-ignore
  return allAwake(board, trace(board, { tilts: board.mirrors.map(({ tilt }) => tilt), put: [] }))
    ? null
    : board;
}
