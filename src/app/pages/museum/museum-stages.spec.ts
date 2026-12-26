import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { advance, answersOf, choose, type MuseumPlay, startPlay } from './museum-game';
import { museumLevels, TOTAL_STAGES } from './museum-levels';
import {
  CHEST,
  isMuddled,
  muddle,
  type MuseumTask,
  museumStage,
  museumStages,
  POOLS,
  ROPES,
  rowOf,
  stepsOf,
} from './museum-stages';
import {
  ageOf,
  firstKid,
  inOrder,
  isApart,
  JOB_IDS,
  jobOf,
  JOBS,
  KID_YEARS,
  LAYER_IDS,
  layerOf,
  older,
  PEOPLE,
  pieceOf,
  type ThingId,
  yearOf,
} from './museum-things';

const SEEDS = Array.from({ length: 60 }, (_, n) => n + 1);
const halls = (stage: number, seed: number) => museumStage(`museum-${stage}`)!.halls(seeded(seed));
/** Every hall of this kind that comes up in any level. */
const every = <K extends MuseumTask['kind']>(kind: K) =>
  museumStages.flatMap(({ halls }) =>
    SEEDS.flatMap((seed) =>
      halls(seeded(seed)).filter(
        (task): task is Extract<MuseumTask, { kind: K }> => task.kind === kind,
      ),
    ),
  );

describe('the halls of The Time Museum', () => {
  it('has twenty levels, and the old ones keep their ids', () => {
    expect(TOTAL_STAGES).toBe(20);
    expect(museumStages.map(({ stage }) => `museum-${stage}`)).toEqual(museumLevels.map(({ id }) => id)); // prettier-ignore
    const old = museumStages.map(({ stage }) => stage).filter((stage) => stage < 15);
    expect(old).toEqual([...old].sort((a, b) => a - b));
    expect(museumStages.at(-1)!.stage).toBe(14);
    expect(museumStage('museum-20')?.stage).toBe(20);
    expect(museumStage('museum-21')).toBeUndefined();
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
            ...('leads' in task ? task.leads.filter((id) => id !== null) : []),
            ...(task.kind === 'between' ? [task.after, task.before] : []),
          ];
          expect(new Set(things).size).toBe(things.length);
          if (task.kind === 'gap' || task.kind === 'parade' || task.kind === 'between') {
            if (task.kind === 'gap') expect(inOrder(task.row)).toBe(true);
            // Nobody has to know a date by heart: everything is clearly apart.
            for (const [n, one] of things.entries())
              for (const other of things.slice(n + 1))
                expect(
                  isApart(one, other, task.kind === 'gap' && task.years ? 1 : 1.3),
                  `${one} ${other}`,
                ).toBe(true);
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
          let count = 0;
          while (play) {
            expect(answersOf(play)).toHaveLength(1);
            const [n] = answersOf(play);
            const { play: next, result } = choose(play, n!);
            expect(result).toBe('right');
            count++;
            play = advance(next);
          }
          expect(count).toBe(stepsOf(task));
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

  it('calls the oldest or the newest first, and in the second hall the other way round', () => {
    const parades = every('parade');
    expect(new Set(parades.map(({ from }) => from))).toEqual(new Set(['old', 'new']));
    for (const { things } of parades) expect(things).toHaveLength(4);
  });

  it('has something newer for every old thing, and only one for its job', () => {
    for (const job of JOB_IDS)
      for (const was of JOBS[job].was) {
        expect(older(was, JOBS[job].now), was).toBe(true);
        expect(JOB_IDS.filter((one) => (JOBS[one].was as readonly ThingId[]).includes(was))).toEqual([job]); // prettier-ignore
      }
    for (const { jobs, queue } of every('job')) {
      expect(new Set(jobs).size).toBe(jobs.length);
      expect(new Set(queue.map(jobOf))).toEqual(new Set(jobs));
    }
    // Over the two halls every job comes up.
    for (const seed of SEEDS)
      expect(new Set(halls(16, seed).flatMap((one) => (one.kind === 'job' ? one.jobs : []))).size).toBe(JOB_IDS.length); // prettier-ignore
  });

  it('digs up what tells the layers apart, also those that nothing is written on', () => {
    const order = (layer: (typeof LAYER_IDS)[number]) => LAYER_IDS.indexOf(layer);
    for (const { layers, leads, blank, queue } of every('dig')) {
      expect(layers).toEqual([...layers].sort((a, b) => order(a) - order(b)));
      layers.forEach((layer, n) => {
        const lead = leads[n];
        if (blank.includes(n)) expect(lead).toBeNull();
        else expect(layerOf(lead!)).toBe(layer);
      });
      // Two of them next to each other could not be told apart.
      for (const n of blank) expect(blank).not.toContain(n + 1);
      expect(new Set(queue.map(layerOf)).size).toBe(queue.length);
      for (const n of blank) expect(queue.map(layerOf)).toContain(layers[n]);
    }
    // What lies deeper is older, whatever it is.
    for (const one of every('dig').flatMap(({ queue }) => queue))
      for (const other of every('dig')[0]!.queue)
        if (order(layerOf(one)!) < order(layerOf(other)!)) expect(older(other, one)).toBe(true);
  });

  it('hangs things on the rope that do not lie on a knot', () => {
    for (const { rope, from } of Object.values(ROPES)) {
      const [first, second] = rope;
      const step = second - first;
      for (const [n, knot] of rope.slice(1).entries()) expect(knot - rope[n]!).toBe(step);
      for (const id of from) {
        expect(pieceOf(rope, id), id).toBeGreaterThanOrEqual(0);
        for (const knot of rope) expect(Math.abs(yearOf(id) - knot), id).toBeGreaterThan(0);
      }
      expect(new Set(from.map((id) => pieceOf(rope, id))).size).toBeGreaterThan(3);
    }
    for (const { rope, queue } of every('rope'))
      expect(new Set(queue.map((id) => pieceOf(rope, id))).size).toBe(queue.length);
  });

  it('asks for the one thing in between, and always has some that are too old and too new', () => {
    for (const { after, before, things } of every('between')) {
      expect(things.filter((id) => older(id, after)).length).toBeGreaterThan(0);
      expect(things.filter((id) => older(before, id)).length).toBeGreaterThan(0);
      expect(things.filter((id) => older(after, id) && older(id, before))).toHaveLength(1);
    }
  });

  it('packs chests in which the newest thing stands out', () => {
    for (const { queue, chests } of every('chest'))
      chests.forEach((chest, n) => {
        const newest = queue[n]!;
        expect(chest).toHaveLength(3);
        expect(new Set(chest).size).toBe(3);
        for (const id of chest) {
          expect(CHEST).toContain(id);
          if (id !== newest) expect(ageOf(id) - ageOf(newest)).toBeGreaterThanOrEqual(10);
        }
      });
    // Every child gets one, and the first one of the three is not always the newest.
    for (const seed of SEEDS) {
      const [task] = halls(20, seed);
      if (task?.kind !== 'chest') throw new Error('chest');
      expect(new Set(task.queue.map(firstKid))).toEqual(new Set(KID_YEARS));
      expect(task.queue).toHaveLength(6);
    }
    const at = every('chest').flatMap(({ queue, chests }) => chests.map((chest, n) => chest.indexOf(queue[n]!))); // prettier-ignore
    for (const n of [0, 1, 2])
      expect(at.filter((one) => one === n).length).toBeGreaterThan(at.length * 0.25);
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
