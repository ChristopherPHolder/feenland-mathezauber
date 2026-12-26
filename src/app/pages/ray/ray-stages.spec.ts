import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { startPlay } from './ray-game';
import { TOTAL_STAGES } from './ray-levels';
import {
  allAwake,
  awake,
  type Board,
  cellKey,
  fewest,
  rightShare,
  settingOf,
  settings,
  solve,
  trace,
} from './ray-optics';
import { targetsOf } from './ray-layout';
import { boardsOf, rayStage, rayStages } from './ray-stages';

const SEEDS = [1, 2, 3, 4, 5, 6];
const halls = (stage: number) =>
  SEEDS.flatMap((seed) => boardsOf(rayStage(`ray-${stage}`)!, seeded(seed * 77)));
const light = (board: Board) => trace(board, settingOf(board));

describe('the halls of The Sunbeam Palace', () => {
  it.each(rayStages.map(({ stage }) => stage))(
    'level %i: every hall can be woken, and never by itself',
    (stage) => {
      for (const board of halls(stage)) {
        const { kind, mirrors, pillars, glasses, crystals, statues, bats, stands, suns } = board;
        // Nothing stands where something else stands already, and everything is inside.
        const cells = [...mirrors, ...pillars, ...glasses, ...crystals, ...statues, ...bats, ...stands]; // prettier-ignore
        expect(new Set(cells.map(cellKey)).size).toBe(cells.length);
        for (const { x, y } of [...cells, ...suns]) {
          expect(x).toBeGreaterThanOrEqual(0);
          expect(y).toBeGreaterThanOrEqual(0);
          expect(x).toBeLessThan(board.cols);
          expect(y).toBeLessThan(board.rows);
        }
        // There is always a choice, and never the same animal twice.
        expect(targetsOf(board).length).toBeGreaterThan(1);
        expect(new Set(statues.map(({ animal }) => animal)).size).toBe(statues.length);
        for (const { animal } of statues) {
          expect(animal).toBeGreaterThan(0);
          expect(animal).toBeLessThanOrEqual(TOTAL_STAGES);
        }
        if (kind === 'guess') {
          expect(awake(board, light(board)).filter(Boolean)).toHaveLength(1);
          expect(statues.length).toBeGreaterThan(2);
          continue;
        }
        expect(solve(board)).not.toBeNull();
        expect(allAwake(board, light(board))).toBe(false);
        expect(startPlay(board).solved).toBe(false);
        expect(rightShare(board)).toBeLessThanOrEqual(0.5);
      }
    },
  );

  it('lets the light in from the start in level 1 only', () => {
    for (const { stage } of rayStages)
      for (const { open } of halls(stage)) expect(open).toBe(stage === 1);
  });

  it('has bats that would wake up, and glass of the wrong colour that gets light', () => {
    // Of all the ways the mirrors can stand, some do meet the trap.
    const reaches = (board: Board, trap: (light: ReturnType<typeof trace>) => boolean) =>
      [...settings(board)].some((setting) => trap(trace(board, setting)));
    const six = halls(6);
    expect(six.filter((board) => reaches(board, ({ bats }) => bats.length > 0)).length).toBeGreaterThan(six.length * 0.8); // prettier-ignore
    for (const board of halls(10)) {
      expect(board.statues.some(({ tint }) => tint)).toBe(true);
      expect(board.glasses.length).toBeGreaterThan(1);
    }
  });

  it('needs every mirror that is in the hand', () => {
    for (const board of [...halls(7), ...halls(12)]) {
      expect(board.stands.length).toBeGreaterThan(board.hand);
      expect(fewest(board)).toBe(board.hand);
    }
  });

  it('lets two sunbeams in, and light go both ways, where a level is about that', () => {
    for (const { suns } of halls(11)) expect(suns).toHaveLength(2);
    for (const { mirrors } of halls(9)) expect(mirrors.some(({ half }) => half)).toBe(true);
  });
});
