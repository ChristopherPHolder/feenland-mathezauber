import type { Foot } from './volt-circuit';
import { type Part, planOf, type VoltPlay } from './volt-game';
import { besides, bowOf, clearOf, type Dot, feetOf, footAt, houseOf, lampAt, lampsOf, middleOf, roomBox, switchAt, switchesOf, wayOf } from './volt-plans'; // prettier-ignore

/** What a finger can mean on the picture: a foot, a lamp or switch, a cable. */
export type Target = { readonly on: 'foot'; readonly foot: Foot } | Part;
export interface Spot {
  readonly key: string;
  readonly target: Target;
  /** Its middle, for whoever plays with the keys. */
  readonly at: Dot;
  /** How far a tap is from it, and how far is still near enough. */
  readonly far: (dot: Dot) => number;
  readonly reach: number;
}
const far = ([x, y]: Dot, [a, b]: Dot) => Math.hypot(x - a, y - b);
/** The glass of a lamp hangs below its socket. */
export const bulbOf = ([x, y]: Dot): Dot => [x, y + 7];

export function spotsOf(play: VoltPlay): readonly Spot[] {
  const { task, struck, solved } = play;
  if (solved) return [];
  const plan = planOf(task);
  const house = houseOf(plan.rooms);
  const near = (key: string, target: Target, at: Dot, reach: number): Spot => ({
    key,
    target,
    at,
    reach,
    far: (dot) => far(at, dot),
  });
  const switches = () =>
    switchesOf(plan).map((n) =>
      near(`s${n}`, { on: 'switch', n }, switchAt(house, plan.spots[n - 1]!).at, 12),
    );
  switch (task.kind) {
    case 'wire':
      return feetOf(plan).map((foot) => near(foot, { on: 'foot', foot }, footAt(house, plan.spots, foot, plan.ways), 10)); // prettier-ignore
    case 'press':
      return switches();
    case 'guess':
      // The whole room means its lamp.
      return lampsOf(plan).map((n) => {
        const { x, y, w, h } = roomBox(house, n);
        const at: Dot = [x + w / 2, y + h / 2];
        const by = ([a, b]: Dot) => Math.max(Math.abs(a - at[0]) - w / 2, Math.abs(b - at[1]) - h / 2, 0); // prettier-ignore
        return { key: `l${n}`, target: { on: 'lamp', n }, at, far: by, reach: 1 };
      });
    case 'where':
      return task.marks
        .filter((n) => !struck.includes(n))
        .map((n) => near(`c${n}`, { on: 'cable', n }, middleOf(wayOf(plan, plan.cables[n]!)), 10));
    case 'fault':
      return [
        ...lampsOf(plan).map((n) => near(`l${n}`, { on: 'lamp', n }, bulbOf(lampAt(house, n)), 9)),
        ...switches(),
        ...plan.cables.map((cable, n): Spot => {
          const way = wayOf(plan, cable);
          // Lamps and switches lie over the cables: they come first.
          return { key: `c${n}`, target: { on: 'cable', n }, at: middleOf(way), far: (dot) => besides(way, dot) + 3, reach: 9 }; // prettier-ignore
        }),
      ];
    case 'spare': {
      const ways = task.cables.map(({ a, b }) => bowOf(plan, a, b));
      return ways.map((way, n) => ({
        key: `c${n}`,
        target: { on: 'cable', n },
        at: clearOf(plan, ways, n).at,
        far: (dot) => besides(way, dot),
        reach: 9,
      }));
    }
    case 'hidden':
      return [
        ...lampsOf(plan).map((n) => near(`l${n}`, { on: 'lamp', n }, bulbOf(lampAt(house, n)), 10)),
        ...switches(),
      ];
    case 'gap':
      return [];
  }
}
/** What lies under a tap. The nearest one counts. */
export function targetAt(play: VoltPlay, dot: Dot): Target | null {
  const [first] = spotsOf(play)
    .map((spot) => ({ target: spot.target, by: spot.far(dot), reach: spot.reach }))
    .filter(({ by, reach }) => by <= reach)
    .sort((one, other) => one.by - other.by);
  return first?.target ?? null;
}
