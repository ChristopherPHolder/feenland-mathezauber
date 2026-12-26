import type { Locale } from '../../core/messages';
import { pastureText, type PastureMessageKey } from './pasture-messages';
import {
  boxOf,
  colOf,
  edgesOf,
  fenceLength,
  grassIn,
  halfCell,
  isRectangle,
  rowOf,
  sidesInTurn,
  sidesOf,
  type Cells,
  type Edges,
  type Grid,
} from './pasture-shapes';
import {
  fenceIn,
  leastFence,
  mostFence,
  type Answer,
  type Ask,
  type Fun,
  type Order,
  type Task,
} from './pasture-tasks';
import type { Wish } from './pasture-levels';

const PLAY = {
  dash: 'playDash',
  nap: 'playNap',
  hide: 'playHide',
  drink: 'playDrink',
  romp: 'playRomp',
} as const;
const WISH: Readonly<Record<Wish, PastureMessageKey>> = {
  run: 'wishRun',
  nest: 'wishNest',
  nook: 'wishNook',
};
const WAYS = ['srRightwards', 'srFrontwards', 'srLeftwards', 'srBackwards'] as const;
const SIDES = ['sideBack', 'sideRight', 'sideFront', 'sideLeft'] as const;

/** Whole sentences about orders and meadows, in one language. */
export class PastureWords {
  constructor(private readonly locale: Locale) {}

  private t(key: PastureMessageKey, values: Readonly<Record<string, string | number>> = {}) {
    return pastureText(this.locale, key, values);
  }

  // ---- What the dragon wants -------------------------------------------------------------------------

  question(task: Task, name: string, asking = false): string {
    switch (task.kind) {
      case 'compare':
        return this.t(task.what === 'tiles' ? 'askBigger' : 'askLonger');
      case 'fence':
        return asking ? this.t('askStepsCount') : this.t('askSteps', { name });
      case 'count':
        if (task.from === 'double') return this.t('askDouble');
        if (task.from === 'halves') return this.t('askHalves');
        if (task.wall) return this.t('askWall');
        if (task.from === 'hidden')
          return task.standing.length
            ? this.t('askHiddenFence', { n: fenceLength(task.grid, task.cells) })
            : this.t('askHiddenTiles', { n: task.cells.length });
        if (task.from === 'plot') return this.t('askPlot');
        if (task.from === 'missing') return this.t('askMissing');
        if (task.signs) return this.t(task.ask.what === 'fence' ? 'askSignFence' : 'askSignTiles');
        if (task.ask.what === 'fence') return this.t('askFence');
        return this.t(task.cloud.length ? 'askCloud' : 'askRows');
      case 'lay':
        if (task.order.shape === 'plot')
          return asking ? this.t('askCoverCount') : this.t('askCover', { name });
        if (task.order.full)
          return this.t(task.wall ? 'askBiggestWall' : 'askBiggest', {
            f: Number(task.order.fence),
          });
        return this.order(task.from, task.order, name);
    }
  }
  private order(from: Task['from'], order: Order, name: string): string {
    const n = order.tiles ?? 0;
    const f = typeof order.fence === 'number' ? order.fence : 0;
    if (order.shape === 'mirror') return this.t('askMirror', { name });
    if (order.shape === 'giant') return this.t('askGiant', { name });
    if (from === 'lean') return this.t('askLean', { name, n, f });
    if (order.fence === 'least') return this.t('askLeast', { n });
    if (order.fence === 'most') return this.t('askMost', { n });
    if (order.not) return this.t('askOther', { name, n, a: order.not[0], b: order.not[1] });
    if (order.shape === 'rect') return this.t('askRect', { name, n });
    if (order.ring) return this.t('askRing', { name, n });
    if (from === 'rolls') return this.t('askRolls', { name, n });
    if (from === 'sameTiles') return this.t('askSameTiles', { name, n, f });
    if (from === 'sameFence') return this.t('askSameFence', { name, n, f });
    if (f)
      return [
        this.t('askGrand', { name, n, f }),
        ...order.wishes.map((wish) => this.t(WISH[wish])),
      ].join(' ');
    return this.t('askFree', { name, n });
  }

  answer(what: Ask['what'], value: Answer): string {
    if (typeof value === 'string') return this.t(value);
    if (what === 'rows') return this.t('answerRows', { n: value });
    return this.t(what === 'tiles' || what === 'needed' ? 'answerTiles' : 'answerFence', {
      n: value,
    });
  }

  // ---- When it is done ---------------------------------------------------------------------------------

  play({ play }: Fun, name: string): string {
    return this.t(PLAY[play], { name });
  }
  /** What there is to see in the finished meadow, in numbers. */
  proof(task: Task, cells: Cells): string {
    const { grid } = task;
    const n = cells.length;
    const f = fenceIn(task, cells).length;
    switch (task.kind) {
      case 'fence':
        return this.t('proofFence', { n: f });
      case 'count':
        if (task.from === 'double') return this.t('proofDouble', { a: n / 2, n });
        if (task.halves)
          return this.t('proofHalves', {
            a: n - task.halves.length,
            h: task.halves.length,
            n: grassIn(cells, task.halves),
          });
        if (task.wall) return this.t('proofWall', { n: f });
        if (task.from === 'hidden' && task.standing.length) {
          const { wide, high } = boxOf(grid, cells);
          return this.t('proofHidden', { a: high, b: wide, n: f });
        }
        if (task.ask.what === 'missing')
          return this.t('proofMissing', { n: f - task.standing.length });
        return task.ask.what === 'fence' ? this.t('proofFence', { n: f }) : this.tiles(grid, cells);
      case 'compare': {
        const tiles = task.left.length - task.right.length;
        const fence = fenceLength(grid, task.left) - fenceLength(grid, task.right);
        if (tiles === 0) return this.t('proofSameTiles');
        if (fence === 0) return this.t('proofSameFence');
        return this.t(tiles * fence < 0 ? 'proofTrap' : 'proofPlain');
      }
      case 'lay':
        if (task.from === 'mirror') return this.t('proofDouble', { a: n / 2, n });
        if (task.from === 'giant') return this.t('proofGiant', { a: n / 4, n });
        if (task.order.full) return this.t('proofBiggest', { n, f });
        if (task.wall) return this.t('proofWall', { n: f });
        if (task.order.fence === 'least') return this.t('proofLeast', { n, f: leastFence(n) });
        if (task.order.fence === 'most') return this.t('proofMost', { n, f: mostFence(n) });
        if (task.from === 'sameTiles') return this.t('proofSameTiles');
        if (task.from === 'sameFence') return this.t('proofSameFence');
        if (typeof task.order.fence === 'number') return this.t('proofFence', { n: f });
        return this.tiles(grid, cells);
    }
  }
  /** "4 in a row, 3 rows", where all rows are alike; else only how many. */
  private tiles(grid: Grid, cells: Cells): string {
    const n = cells.length;
    const { wide, high } = boxOf(grid, cells);
    return isRectangle(grid, cells) && wide > 1 && high > 1
      ? this.t('proofRows', { a: high, b: wide, n })
      : this.t('proofTiles', { n });
  }

  // ---- For a screen reader -------------------------------------------------------------------------------

  cell(grid: Grid, cell: number): string {
    return this.t('cell', { r: rowOf(grid, cell) + 1, c: colOf(grid, cell) + 1 });
  }
  row(row: number): string {
    return this.t('row', { r: row + 1 });
  }
  /** A side of a tile of this meadow. */
  side(grid: Grid, cells: Cells, edge: number): string {
    for (const cell of cells) {
      const side = edgesOf(grid, cell).indexOf(edge);
      if (side >= 0)
        return this.t(SIDES[side], { r: rowOf(grid, cell) + 1, c: colOf(grid, cell) + 1 });
    }
    return '';
  }
  /** "row 1, places 2, 3, 4; row 2, places 2, 3". */
  places(grid: Grid, cells: Cells): string {
    if (!cells.length) return this.t('srNone');
    const rows = new Map<number, number[]>();
    for (const cell of [...cells].sort((a, b) => a - b)) {
      const row = rowOf(grid, cell);
      rows.set(row, [...(rows.get(row) ?? []), colOf(grid, cell) + 1]);
    }
    return [...rows]
      .map(([row, places]) => this.t('srRowTiles', { r: row + 1, list: places.join(', ') }))
      .join('; ');
  }
  /** What lies on the hill now. */
  scene(task: Task, laid: Cells, fence: Edges): string {
    const ground = this.ground(task, laid, fence);
    if (task.wall) return `${this.t('srWall')} ${ground}`;
    return task.brook
      ? `${this.t(task.brook === 'up' ? 'srBrookUp' : 'srBrookAcross')} ${ground}`
      : ground;
  }
  private ground(task: Task, laid: Cells, fence: Edges): string {
    const { grid } = task;
    if (task.kind === 'compare')
      return [
        this.t('srLeft', { list: this.places(grid, task.left) }),
        this.t('srRight', { list: this.places(grid, task.right) }),
      ].join(' ');
    if (task.kind === 'lay') {
      const free = task.plot.filter((cell) => !laid.includes(cell));
      const all = [...(task.given ?? []), ...laid];
      const grass = this.t('srMeadow', { list: this.places(grid, all) });
      return free.length
        ? `${grass} ${this.t('srEarth', { list: this.places(grid, free) })}`
        : grass;
    }
    if (task.kind === 'count') {
      if (task.seen)
        return `${this.t('srMeadow', { list: this.places(grid, task.seen) })} ${this.t('srClouds')}`;
      if (task.halves) {
        const cut = task.halves.map(halfCell);
        const whole = this.places(
          grid,
          task.cells.filter((cell) => !cut.includes(cell)),
        );
        return `${this.t('srMeadow', { list: whole })} ${this.t('srHalves', { list: this.places(grid, cut) })}`;
      }
      if (task.bare) return this.t('srEarth', { list: this.places(grid, task.cells) });
      if (task.signs)
        return this.t('srSides', {
          // With the way each one goes: lengths alone fit more than one meadow.
          list: sidesInTurn(grid, task.cells)
            .map(({ way, length }) => this.t(WAYS[way], { n: length }))
            .join(', '),
        });
    }
    const grass = this.t('srMeadow', { list: this.places(grid, task.cells) });
    const open = task.kind === 'count' && task.standing.length > 0;
    if (!open) return grass;
    const all = sidesOf(grid, task.cells).flatMap(({ edges }) => edges);
    const list = all
      .filter((edge) => !fence.includes(edge))
      .map((edge) => this.side(grid, task.cells, edge))
      .join('; ');
    return `${grass} ${this.t('srOpen', { list: list || this.t('srNone') })}`;
  }
}
