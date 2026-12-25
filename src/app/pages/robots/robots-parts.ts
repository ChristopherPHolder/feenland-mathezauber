/**
 * The parts of a robot are shapes of two to five squares. A part lies in the child's hand in a pose:
 * turned by quarters and, where the level allows it, turned over. All of this is plain arithmetic on
 * squares, so the scenes, the desk and the solver agree on what fits.
 */
export type Cell = readonly [x: number, y: number];

const DRAWN = {
  fuse: '##',
  spring: '###',
  horn: '##/#.',
  pipe: '####',
  crank: '###/#..',
  propeller: '###/.#.',
  battery: '##/##',
  cable: '##./.##',
  motor: '##/##/#.',
  lever: '####/#...',
  magnet: '#.#/###',
  bracket: '#../#../###',
  hammer: '###/.#./.#.',
  chain: '##../.###',
  key: '####/.#..',
  stairs: '#../##./.##',
} as const;
export type Part = keyof typeof DRAWN;
export const PARTS = Object.keys(DRAWN) as readonly Part[];

/** The squares of a drawing, row by row. */
export const cellsOf = (drawn: string): readonly Cell[] =>
  drawn
    .split('/')
    .flatMap((row, y) => [...row].flatMap((sign, x) => (sign === '#' ? [[x, y] as const] : [])));

const BASE = Object.fromEntries(PARTS.map((part) => [part, cellsOf(DRAWN[part])])) as Readonly<
  Record<Part, readonly Cell[]>
>;
export const sizeOf = (part: Part): number => BASE[part].length;

/** First turned by so many quarters, then looked at from behind. `turn` may run past a full turn. */
export interface Pose {
  readonly turn: number;
  readonly mirror: boolean;
}
export const STRAIGHT: Pose = { turn: 0, mirror: false };
/** A quarter to the right, as the child sees it. */
export const turned = ({ turn, mirror }: Pose): Pose => ({
  turn: turn + (mirror ? -1 : 1),
  mirror,
});
/** Turned over like the page of a book. */
export const flipped = ({ turn, mirror }: Pose): Pose => ({ turn, mirror: !mirror });

/** Pushed to the upper left corner, row by row. */
function tidy(cells: readonly Cell[]): readonly Cell[] {
  const left = Math.min(...cells.map(([x]) => x));
  const top = Math.min(...cells.map(([, y]) => y));
  return cells
    .map(([x, y]): Cell => [x - left, y - top])
    .sort(([ax, ay], [bx, by]) => ay - by || ax - bx);
}
const quarters = (turn: number) => ((turn % 4) + 4) % 4;
const posed = new Map<string, readonly Cell[]>();
/** The squares of a part in a pose, from its upper left corner. */
export function poseCells(part: Part, { turn, mirror }: Pose): readonly Cell[] {
  const key = `${part}${quarters(turn)}${mirror}`;
  const known = posed.get(key);
  if (known) return known;
  let cells = BASE[part];
  for (let n = 0; n < quarters(turn); n++) cells = cells.map(([x, y]): Cell => [-y, x]);
  if (mirror) cells = cells.map(([x, y]): Cell => [-x, y]);
  const done = tidy(cells);
  posed.set(key, done);
  return done;
}
export const extentOf = (cells: readonly Cell[]) => ({
  width: Math.max(...cells.map(([x]) => x)) + 1,
  height: Math.max(...cells.map(([, y]) => y)) + 1,
});
export const sameCells = (a: readonly Cell[], b: readonly Cell[]): boolean =>
  a.length === b.length && a.every(([x, y], n) => x === b[n]![0] && y === b[n]![1]);

/** What a child may do with the parts on a level. */
export type Freedom = 'still' | 'turn' | 'flip';
/** The poses that look different, starting with the one the part has. */
export function posesOf(part: Part, from: Pose, freedom: Freedom): readonly Pose[] {
  if (freedom === 'still') return [from];
  const found: Pose[] = [];
  for (const mirror of freedom === 'flip' ? [from.mirror, !from.mirror] : [from.mirror])
    for (let n = 0; n < 4; n++) {
      const pose = { turn: from.turn + n, mirror };
      if (!found.some((one) => sameCells(poseCells(part, one), poseCells(part, pose))))
        found.push(pose);
    }
  return found;
}
/** Turning it over makes another shape of it, which no turning does. */
export const hasTwoSides = (part: Part): boolean =>
  posesOf(part, STRAIGHT, 'flip').length > posesOf(part, STRAIGHT, 'turn').length;

/** The corners round some squares, clockwise; a second loop goes round every hole the other way. */
export function cornersOf(cells: readonly Cell[]): readonly (readonly Cell[])[] {
  const has = (x: number, y: number) => cells.some(([cx, cy]) => cx === x && cy === y);
  // Every edge with the squares on its right hand.
  const next = new Map<string, Cell[]>();
  const add = (from: Cell, to: Cell) =>
    next.set(from.join(), [...(next.get(from.join()) ?? []), to]);
  for (const [x, y] of cells) {
    if (!has(x, y - 1)) add([x, y], [x + 1, y]);
    if (!has(x + 1, y)) add([x + 1, y], [x + 1, y + 1]);
    if (!has(x, y + 1)) add([x + 1, y + 1], [x, y + 1]);
    if (!has(x - 1, y)) add([x, y + 1], [x, y]);
  }
  const loops: (readonly Cell[])[] = [];
  while (next.size) {
    const start = next.keys().next().value!;
    const loop: Cell[] = [];
    let at = start.split(',').map(Number) as unknown as Cell;
    let way: Cell = [0, 0];
    do {
      const from = next.get(at.join())!;
      // Where two squares only touch at a corner, turn right to stay with the same square.
      const right = from.findIndex(([x, y]) => x - at[0] === -way[1] && y - at[1] === way[0]);
      const [to] = from.splice(Math.max(0, right), 1);
      if (!from.length) next.delete(at.join());
      way = [to![0] - at[0], to![1] - at[1]];
      loop.push(at);
      at = to!;
    } while (at.join() !== start);
    loops.push(
      loop.filter((here, n) => {
        const [a, b] = [loop.at(n - 1)!, loop[(n + 1) % loop.length]!];
        return unit(a, here).join() !== unit(here, b).join();
      }),
    );
  }
  return loops;
}
const unit = ([ax, ay]: Cell, [bx, by]: Cell): Cell => [Math.sign(bx - ax), Math.sign(by - ay)];

/** A rounded corner: come from `from`, bend round `by`, go on at `to`. */
export interface Bend {
  readonly from: Cell;
  readonly by: Cell;
  readonly to: Cell;
}
/** The outline of some squares, pulled in by `inset`, with round corners. */
export const bendsOf = (
  cells: readonly Cell[],
  inset: number,
  round: number,
): readonly (readonly Bend[])[] =>
  cornersOf(cells).map((corners) =>
    corners.map((at, n) => {
      const into = unit(corners.at(n - 1)!, at);
      const out = unit(at, corners[(n + 1) % corners.length]!);
      // The inside is on the right hand of both edges.
      const x = at[0] + (-into[1] - out[1]) * inset;
      const y = at[1] + (into[0] + out[0]) * inset;
      return {
        from: [x - into[0] * round, y - into[1] * round],
        by: [x, y],
        to: [x + out[0] * round, y + out[1] * round],
      };
    }),
  );
const text = (at: Cell) => at.map((value) => Math.round(value * 1000) / 1000).join(' ');
/** The same as an SVG path, one unit a square. */
export const outlineOf = (cells: readonly Cell[], inset = 0, round = 0.2): string =>
  bendsOf(cells, inset, round)
    .map(
      (bends) =>
        bends
          .map(({ from, by, to }, n) => `${n ? 'L' : 'M'}${text(from)}Q${text(by)} ${text(to)}`)
          .join('') + 'Z',
    )
    .join('');
