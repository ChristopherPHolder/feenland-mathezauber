import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { startPlay } from './ray-game';
import { TOTAL_STAGES } from './ray-cards';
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
const MANY = Array.from({ length: 30 }, (_, n) => n + 1);
const halls = (stage: number) =>
  (stage > 14 ? MANY : SEEDS).flatMap((seed) =>
    boardsOf(rayStage(`ray-${stage}`)!, seeded(seed * 77)),
  );
const light = (board: Board) => trace(board, settingOf(board));

describe('the halls of The Sunbeam Palace', () => {
  it.each(rayStages.map(({ stage }) => stage))(
    'level %i: every hall can be woken, and never by itself',
    (stage) => {
      for (const board of halls(stage)) {
        const { kind, mirrors, pillars, glasses, crystals, statues, bats, stands, suns } = board; // prettier-ignore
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
        const rail = mirrors.some((one) => one.rail);
        expect(targetsOf(board).length).toBeGreaterThan(rail ? 0 : 1);
        expect(new Set(statues.map(({ animal }) => animal)).size).toBe(statues.length);
        for (const { animal } of statues) {
          expect(animal).toBeGreaterThan(0);
          expect(animal).toBeLessThanOrEqual(TOTAL_STAGES);
        }
        // A rail has nothing on it, and its mirror starts on one of its places.
        const rails = mirrors.flatMap(({ rail = [] }) => rail);
        const prisms = board.prisms ?? [];
        const others = [...cells.filter((cell) => !mirrors.some((one) => one === cell && one.rail)), ...prisms, ...rails]; // prettier-ignore
        expect(new Set(others.map(cellKey)).size).toBe(others.length);
        for (const mirror of mirrors)
          if (mirror.rail) expect(mirror.rail.map(cellKey)).toContain(cellKey(mirror));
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

  it('needs every stone, and one stone can give shade to two bats', () => {
    const boards = halls(15);
    for (const board of boards) {
      expect(board.kind).toBe('shade');
      expect(fewest(board)).toBe(board.hand);
      expect(board.stands.length).toBeGreaterThan(board.hand);
      // Without a stone every bat is hit, and every animal is awake already.
      const now = light(board);
      expect(new Set(now.bats.map(({ n }) => n)).size).toBe(board.bats.length);
      expect(awake(board, now).every(Boolean)).toBe(true);
      // Some of the places are in the light of an animal.
      const spoils = board.stands.some((_, n) => !awake(board, trace(board, { ...settingOf(board), put: board.stands.map((__, k) => (k === n ? 'stone' : null)) })).every(Boolean)); // prettier-ignore
      expect(spoils).toBe(true);
    }
    expect(boards.some(({ bats, hand }) => bats.length > hand)).toBe(true);
  });

  it('has mirrors on chains and on rails where a level is about that, and the light needs them', () => {
    for (const { mirrors } of halls(16)) {
      const twins = mirrors.flatMap(({ twin }) => (twin === undefined ? [] : [twin]));
      expect(twins.length).toBeGreaterThan(1);
      for (const twin of twins) expect(twins.filter((one) => one === twin)).toHaveLength(2);
    }
    for (const board of halls(17)) {
      const slides = board.mirrors.filter(({ rail }) => rail);
      expect(slides.length).toBeGreaterThan(0);
      for (const { rail } of slides) expect(rail).toHaveLength(3);
      expect(rightShare(board)).toBeLessThan(0.35);
    }
  });

  it('has one right window, and mirrors behind all the others', () => {
    for (const board of halls(18)) {
      const ways = [...settings(board)].map((setting) => trace(board, setting));
      expect(ways).toHaveLength(board.suns.length);
      expect(ways.filter((way) => allAwake(board, way))).toHaveLength(1);
      for (const { legs } of ways) expect(legs.some(({ meets }) => meets === 'mirror')).toBe(true);
    }
  });

  it('takes light apart, and every animal waits for a colour of its own', () => {
    for (const board of halls(19)) {
      expect(board.prisms).toHaveLength(1);
      const tints = board.statues.map(({ tint }) => tint);
      expect(tints.length).toBeGreaterThan(1);
      expect(tints).not.toContain(null);
      expect(new Set(tints).size).toBe(tints.length);
    }
  });

  it('has all of that in the throne room, and its last hall is the biggest', () => {
    const [seeded77] = SEEDS;
    const last = boardsOf(rayStage('ray-20')!, seeded(seeded77!));
    expect(last.map(({ kind }) => kind)).toEqual(['gate', 'turn', 'shade', 'turn', 'turn']);
    expect(last.at(-1)).toMatchObject({ cols: 7, rows: 5 });
  });
});
