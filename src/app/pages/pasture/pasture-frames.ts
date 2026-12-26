import type { PastureFrame } from './pasture-frame';
import { fenceLength, fenceOf, homeFence, offWall, type Cells, type Edges } from './pasture-shapes';
import { blockedBy, fenceIn, finished, funIn, judge, pondOf, type Task } from './pasture-tasks';

/** What the child has done to the order at hand. */
export interface Work {
  readonly laid: Cells;
  readonly fence: Edges;
  /** The grass or the fence is complete: now the dragon asks how many. */
  readonly asking: boolean;
  readonly solved: boolean;
}
export const workFor = (task: Task): Work => ({
  laid: task.kind === 'lay' ? task.start : [],
  fence: [],
  asking: false,
  solved: false,
});

/** Whether everything is laid or built, so the question can come. */
export function isBuilt(task: Task, work: Pick<Work, 'laid' | 'fence'>): boolean {
  if (task.kind === 'fence') return work.fence.length === fenceLength(task.grid, task.cells);
  return task.kind === 'lay' && judge(task, work.laid) === null;
}

/**
 * The fence round a finished meadow: on every side where the grass ends. The water keeps the
 * dragon in by itself, so it can drink there; what stands inside a plot is fenced in with it.
 */
export function closedFence(task: Task, cells: Cells): Edges {
  const { grid, things } = task;
  if (task.from === 'plot') return fenceOf(grid, [...cells, ...blockedBy(things)]);
  if (task.kind === 'count' && task.halves) return homeFence(grid, cells, task.halves);
  const fence = fenceOf(grid, cells, pondOf(things));
  return task.wall ? offWall(grid, fence) : fence;
}

type HillView = Pick<
  PastureFrame,
  | 'grid'
  | 'things'
  | 'plot'
  | 'cells'
  | 'mown'
  | 'cloud'
  | 'fence'
  | 'pegs'
  | 'fun'
  | 'wall'
  | 'brook'
  | 'halves'
>;

/** What lies and stands on the hill for this order, at this moment. */
export function hillView(task: Task, work: Work): HillView {
  const { grid, things } = task;
  const { solved } = work;
  const home = finished(task, work.laid);
  const base = {
    grid,
    things,
    wall: task.wall,
    brook: task.brook,
    mown: false,
    cloud: [],
    pegs: false,
    fun: solved ? funIn(grid, home, things, task.kind === 'lay' ? task.order.wishes : []) : null,
  } as const;
  const closed = solved ? closedFence(task, home) : [];
  switch (task.kind) {
    case 'lay':
      return {
        ...base,
        plot: task.given ? [...task.given, ...task.plot] : task.plot,
        cells: home,
        fence: solved ? closed : task.counts ? fenceIn(task, work.laid) : [],
      };
    case 'fence':
      return {
        ...base,
        plot: task.cells,
        cells: task.cells,
        pegs: true,
        fence: solved ? closed : work.fence,
      };
    case 'compare': {
      // Both are built already: what is inside and what goes round are there to be looked at.
      const both = [...task.left, ...task.right];
      return { ...base, plot: both, cells: both, fence: fenceOf(grid, both) };
    }
    case 'count':
      return {
        ...base,
        plot: task.seen ?? task.cells,
        cells: solved ? task.cells : task.bare ? [] : (task.seen ?? task.cells),
        halves: task.halves,
        // Once it is solved the mown lawn turns into tiles, so the number can be seen.
        mown: task.signs && !solved,
        cloud: solved ? [] : task.cloud,
        pegs: (task.ask.what === 'fence' && !task.wall) || task.ask.what === 'missing',
        fence: solved ? closed : task.standing,
      };
  }
}
