import { describe, expect, it } from 'vite-plus/test';
import {
  allAwake,
  awake,
  type Board,
  bounce,
  settingOf,
  settings,
  solve,
  STEP,
  type Tilt,
  trace,
  type Way,
} from './ray-optics';

const hall = (more: Partial<Board>): Board => ({
  kind: 'turn',
  cols: 4,
  rows: 3,
  suns: [{ x: 0, y: 2, way: 0 }],
  mirrors: [],
  pillars: [],
  glasses: [],
  crystals: [],
  statues: [],
  bats: [],
  stands: [],
  hand: 0,
  open: false,
  ...more,
});
const light = (board: Board) => trace(board, settingOf(board));
const mirror = (x: number, y: number, tilt: Tilt, half = false) => ({ x, y, tilt, half });
const statue = (x: number, y: number, tint: 'red' | 'blue' | null = null) => ({ x, y, animal: 1, tint }); // prettier-ignore

describe('light', () => {
  it('goes straight on to the wall', () => {
    const { legs } = light(hall({}));
    expect(legs).toMatchObject([{ from: { x: -1, y: 2 }, to: { x: 4, y: 2 }, meets: 'wall' }]);
  });

  it('goes round the corner at a mirror, and back again the same way', () => {
    for (const tilt of ['/', '\\'] as const)
      for (const way of [0, 1, 2, 3] as Way[]) {
        const on = bounce(way, tilt);
        // Always a right angle …
        expect(Math.abs(STEP[on][0] * STEP[way][0] + STEP[on][1] * STEP[way][1])).toBe(0);
        // … and light that comes from there goes back to where it came from.
        expect(bounce(((on + 2) % 4) as Way, tilt)).toBe((way + 2) % 4);
      }
    const board = hall({ mirrors: [mirror(2, 2, '/')], statues: [statue(2, 0)] });
    expect(light(board).statues).toEqual([{ n: 0, light: 'sun', far: 5 }]);
  });

  it('stops at stone and at whoever it wakes', () => {
    const board = hall({ pillars: [{ x: 1, y: 2 }], statues: [statue(3, 2)] });
    expect(light(board).statues).toEqual([]);
    expect(light(board).legs[0]!.meets).toBe('stone');
    const two = hall({ statues: [statue(1, 2), statue(3, 2)] });
    expect(awake(two, light(two))).toEqual([true, false]);
  });

  it('goes both ways at a pane of glass', () => {
    const board = hall({ mirrors: [mirror(1, 2, '/', true)], statues: [statue(1, 0), statue(3, 2)] }); // prettier-ignore
    expect(allAwake(board, light(board))).toBe(true);
  });

  it('keeps one colour behind coloured glass, and none behind two', () => {
    const red = { x: 1, y: 2, tint: 'red' } as const;
    const board = (tint: 'red' | 'blue') => hall({ glasses: [red], statues: [statue(3, 2, tint)] });
    expect(allAwake(board('red'), light(board('red')))).toBe(true);
    expect(allAwake(board('blue'), light(board('blue')))).toBe(false);
    const both = hall({ glasses: [red, { x: 2, y: 2, tint: 'blue' }], statues: [statue(3, 2)] });
    expect(light(both).statues).toEqual([]);
  });

  it('must meet every crystal, and no bat', () => {
    const board = hall({ statues: [statue(3, 2)], crystals: [{ x: 1, y: 2 }] });
    expect(allAwake(board, light(board))).toBe(true);
    const more = hall({ statues: [statue(3, 2)], crystals: [{ x: 1, y: 0 }] });
    expect(allAwake(more, light(more))).toBe(false);
    const bat = hall({ statues: [statue(3, 2)], suns: [{ x: 0, y: 2, way: 0 }, { x: 0, y: 0, way: 0 }], bats: [{ x: 2, y: 0 }] }); // prettier-ignore
    expect(allAwake(bat, light(bat))).toBe(false);
  });

  it('comes to an end when it goes round in a circle', () => {
    const ring = [mirror(1, 0, '/'), mirror(3, 0, '\\'), mirror(3, 2, '/'), mirror(1, 2, '\\', true)]; // prettier-ignore
    expect(light(hall({ mirrors: ring })).legs.length).toBeLessThan(12);
  });
});

describe('the ways mirrors can stand', () => {
  it('are all tried, with no more mirrors than there are', () => {
    const board = hall({ kind: 'set', stands: [{ x: 1, y: 2 }, { x: 2, y: 2 }], hand: 1, mirrors: [mirror(3, 1, '/')] }); // prettier-ignore
    const all = [...settings(board)];
    expect(all).toHaveLength(2 * (1 + 2 * 2));
    expect(new Set(all.map((one) => JSON.stringify(one))).size).toBe(all.length);
    expect(solve(hall({ statues: [statue(2, 0)] }))).toBeNull();
  });
});
