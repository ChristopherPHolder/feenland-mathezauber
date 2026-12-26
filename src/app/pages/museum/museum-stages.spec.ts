import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { advance, answersOf, type MuseumPlay, startPlay } from './museum-game';
import { TOTAL_STAGES } from './museum-levels';
import {
  isMuddled,
  muddle,
  museumStage,
  museumStages,
  POOLS,
  rowOf,
  stepsOf,
} from './museum-stages';
import { firstKid, inOrder, isApart, KID_YEARS, PEOPLE, type ThingId } from './museum-things';

const SEEDS = Array.from({ length: 60 }, (_, n) => n + 1);
const halls = (stage: number, seed: number) => museumStages[stage - 1]!.halls(seeded(seed));

describe('the halls of The Time Museum', () => {
  it('has fourteen levels', () => {
    expect(museumStages).toHaveLength(TOTAL_STAGES);
    expect(museumStage('museum-14')?.stage).toBe(14);
    expect(museumStage('museum-15')).toBeUndefined();
    expect(museumStage(null)).toBeUndefined();
  });

  it.each(museumStages.map(({ stage }) => stage))(
    'level %i: wants three to eight answers, and never the same thing twice in a hall',
    (stage) => {
      for (const seed of SEEDS) {
        const all = halls(stage, seed);
        const steps = all.reduce((sum, hall) => sum + stepsOf(hall), 0);
        expect(steps).toBeGreaterThanOrEqual(3);
        expect(steps).toBeLessThanOrEqual(8);
        for (const task of all) {
          expect(isMuddled(task)).toBe(true);
          const things: ThingId[] = [
            ...('row' in task ? task.row : []),
            ...('queue' in task ? task.queue : []),
            ...('things' in task ? task.things : []),
          ];
          expect(new Set(things).size).toBe(things.length);
          if (task.kind === 'gap') {
            expect(inOrder(task.row)).toBe(true);
            // Nobody has to know a date by heart: everything is clearly apart.
            for (const [n, one] of things.entries())
              for (const other of things.slice(n + 1))
                expect(isApart(one, other, task.years ? 1 : 1.25), `${one} ${other}`).toBe(true);
          }
          if (task.kind === 'whose')
            for (const who of task.people)
              expect(task.queue.some((id) => (PEOPLE[who].has as readonly ThingId[]).includes(id))).toBe(true); // prettier-ignore
          if (task.kind === 'odd') {
            expect(task.odd.length).toBe(stage === 13 ? 2 : 1);
            expect(task.things.length).toBeLessThanOrEqual(6);
          }
        }
      }
    },
  );

  it('has one right place for every answer', () => {
    for (const { stage } of museumStages)
      for (const seed of SEEDS.slice(0, 12))
        for (const task of halls(stage, seed)) {
          if (task.kind === 'sort' || task.kind === 'odd') continue;
          let play: MuseumPlay | null = startPlay(task);
          expect(answersOf(play)).toHaveLength(1);
          expect(answersOf(play)[0]).toBeGreaterThanOrEqual(0);
          play = advance(play);
          if (play) expect(answersOf(play)[0]).toBeGreaterThanOrEqual(0);
        }
  });

  it('the first new thing does not always go to the same side', () => {
    const sides = SEEDS.map((seed) => answersOf(startPlay(halls(1, seed)[0]!))[0]);
    const left = sides.filter((n) => n === 0).length;
    expect(left).toBeGreaterThan(12);
    expect(left).toBeLessThan(48);
  });

  it('shows every child something in the level with the children', () => {
    for (const seed of SEEDS) {
      const [task] = halls(12, seed);
      if (task?.kind !== 'first') throw new Error('children');
      expect(new Set(task.queue.map(firstKid))).toEqual(new Set(KID_YEARS));
    }
  });

  it('mixes up exactly as many things as it says', () => {
    const swapsNeeded = (mixed: readonly ThingId[], right: readonly ThingId[]) => {
      const row = [...mixed];
      let swaps = 0;
      right.forEach((id, n) => {
        if (row[n] === id) return;
        const from = row.indexOf(id);
        [row[n], row[from]] = [row[from]!, row[n]!];
        swaps++;
      });
      return swaps;
    };
    for (const seed of SEEDS) {
      const random = seeded(seed);
      const row = rowOf('all', 6, 1.3, random);
      expect(row).toHaveLength(6);
      expect(inOrder(row)).toBe(true);
      for (const n of [1, 2, 3]) expect(swapsNeeded(muddle(row, n, random), row)).toBe(n);
    }
  });

  it('always finds enough things that are clearly apart', () => {
    for (const pool of Object.keys(POOLS) as (keyof typeof POOLS)[])
      for (const seed of SEEDS) {
        const row = rowOf(pool, 5, pool === 'easy' ? 1.6 : 1.25, seeded(seed));
        expect(row, pool).toHaveLength(5);
      }
  });
});
