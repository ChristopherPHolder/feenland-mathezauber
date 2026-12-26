import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { ballLevels } from './ball-cards';
import { goBack, helpFor, isUntouched, judge, leave, startPlay, touch } from './ball-game';
import { answersIn, ballStage, ballStages, empties, openRound, refill } from './ball-stages';
import {
  FEATURES,
  fits,
  keyOf,
  matchOf,
  spreadOf,
  type Trio,
  triosIn,
  valueOf,
  type Wing,
} from './ball-wings';

const SEEDS = Array.from({ length: 40 }, (_, n) => n * 37 + 3);
const of = (kinds: readonly string[]) => ballStages.filter(({ kind }) => kinds.includes(kind));

describe('The levels', () => {
  it('finds a level by its id', () => {
    expect(ballStage('ball-10')?.kind).toBe('rival');
    expect(ballStage('ball-21')).toBeUndefined();
    expect(ballStages.map(({ stage }) => `ball-${stage}`)).toEqual(ballLevels.map(({ id }) => id));
    expect(ballStage(null)).toBeUndefined();
  });

  it.each(ballStages)(
    'level $stage: nobody is there twice, and only its features differ',
    (level) => {
      for (const seed of SEEDS)
        for (const task of openRound(level, seeded(seed))) {
          const all = [...task.there, ...task.field];
          if (!level.parts.length) expect(task.field).toHaveLength(level.field);
          expect(new Set(task.field.map(keyOf)).size).toBe(task.field.length);
          FEATURES.filter((feature) => !task.features.includes(feature)).forEach((feature) =>
            expect(new Set(all.map((wing) => valueOf(wing, feature))).size).toBe(1),
          );
        }
    },
  );

  it.each(of(['third']))(
    'level $stage: one fits, and every feature has to be looked at',
    (level) => {
      for (const seed of SEEDS)
        for (const { there, field, features } of openRound(level, seeded(seed))) {
          const trio = (one: Wing) => [...there, one] as unknown as Trio;
          const good = field.filter((one) => fits(trio(one)));
          expect(good).toHaveLength(1);
          const spread = spreadOf(trio(good[0]!));
          expect(spread).toBeGreaterThanOrEqual(level.spread[0]);
          expect(spread).toBeLessThanOrEqual(level.spread[1]);
          for (const feature of features)
            expect(field.some((one) => matchOf(trio(one), feature) === 'odd')).toBe(true);
        }
    },
  );

  it.each(of(['find', 'whether']))(
    'level $stage: one trio, or none where that is the answer',
    (level) => {
      for (const seed of SEEDS) {
        const tasks = openRound(level, seeded(seed));
        for (const { field, want } of tasks) expect(triosIn(field)).toHaveLength(want);
        if (level.kind === 'whether')
          expect(tasks.filter(({ want }) => !want)).toHaveLength(level.tasks / 2);
      }
    },
  );

  it.each(of(['clear', 'rival']))('level $stage: there is always a next trio', (level) => {
    for (const seed of SEEDS.slice(0, 15)) {
      const random = seeded(seed);
      for (const task of openRound(level, random)) {
        let field: readonly (Wing | null)[] = task.field;
        for (let n = 0; n < task.want; n++) {
          const trios = triosIn(field);
          expect(trios.length).toBeGreaterThan(0);
          const gone = trios[Math.floor(random() * trios.length)]!;
          field = field.map((wing, at) => (gone.includes(at) ? null : wing));
          if (task.refills) field = refill(field, level.features, random);
        }
        if (!task.refills) expect(field.every((wing) => !wing)).toBe(true);
      }
    }
  });

  // Every single task, also those of the mixed ball.
  const tasksOf = (kind: string) =>
    ballStages.flatMap((level) =>
      SEEDS.flatMap((seed) => openRound(level, seeded(seed)).filter((task) => task.kind === kind)),
    );
  it('one dances alone: exactly two others go with it', () => {
    for (const { there, field, want } of tasksOf('partner')) {
      expect(want).toBe(1);
      const good = field.flatMap((a, n) =>
        field.slice(n + 1).filter((b) => fits([there[0]!, a, b])),
      );
      expect(good).toHaveLength(1);
    }
  });
  it('of three who dance one is wrong: one change is right, and only one', () => {
    for (const task of tasksOf('swap')) {
      const play = startPlay(task);
      expect(isUntouched(play)).toBe(true);
      expect(judge(play)!.good).toBe(false);
      let good = 0;
      for (const out of task.wrong)
        for (const n of task.field.keys())
          if (!task.wrong.includes(n) && judge(touch(touch(play, out), n))!.good) good++;
      expect(good).toBe(1);
      expect(helpFor(play, true).places).toHaveLength(2);
      expect(helpFor(play, true).places.some((n) => task.wrong.includes(n))).toBe(false);
    }
  });
  it('the moon wishes one trio of several, and says enough to know which', () => {
    for (const { field, wish, features } of tasksOf('wish')) {
      const trios = triosIn(field);
      expect(trios.length).toBeGreaterThan(1);
      const asked = Object.entries(wish!);
      expect(asked.length).toBeGreaterThan(0);
      expect(asked.length).toBeLessThan(features.length);
      const good = trios.filter((places) =>
        asked.every(
          ([feature, how]) =>
            matchOf(places.map((n) => field[n]!) as unknown as Trio, feature as 'dots') === how,
        ),
      );
      expect(good).toHaveLength(1);
    }
  });
  it('nobody is left over: there is a way for all nine, and one trio that spoils it', () => {
    for (const task of tasksOf('plan')) {
      expect(empties(task.field)).toBe(true);
      const good = answersIn(task, task.field).map((trio) => trio.join());
      const spoils = triosIn(task.field).filter((trio) => !good.includes(trio.join()));
      expect(good.length).toBeGreaterThan(0);
      expect(spoils.length).toBeGreaterThan(0);
      let play = startPlay(task);
      const bad = spoils[0]!.reduce(touch, play);
      expect(judge(bad)).toMatchObject({ good: false, why: 'left' });
      play = goBack(bad);
      // Whichever good trio is taken, it always goes on to the last one.
      const random = seeded(3);
      while (play.found.length < task.want) {
        const next = answersIn(task, play.field);
        expect(next.length).toBeGreaterThan(0);
        play = next[Math.floor(random() * next.length)]!.reduce(touch, play);
        expect(judge(play)!.good).toBe(true);
        play = leave(play, 'me', random);
      }
      expect(play.field.every((wing) => !wing)).toBe(true);
    }
  });
  it('golden lanterns: at every turn there is a trio for two and one for a single lantern', () => {
    for (const level of ballStages.filter(({ gold }) => gold))
      for (const seed of SEEDS) {
        const random = seeded(seed);
        let play = startPlay(openRound(level, random)[0]!);
        while (play.found.length < level.want) {
          const lights = triosIn(play.field).map((trio) => judge(trio.reduce(touch, play))!.lights);
          expect(new Set(lights)).toEqual(new Set([1, 2]));
          const trio = triosIn(play.field)[Math.floor(random() * lights.length)]!;
          play = leave(trio.reduce(touch, play), 'me', random);
        }
        expect(play.found).toHaveLength(level.want);
      }
  });
  it('the mixed ball asks something else every time', () => {
    const { parts } = ballStage('ball-20')!;
    expect(new Set(parts.map(({ kind }) => kind)).size).toBe(parts.length);
  });

  it('a rival can be beaten: whoever sees every trio has more than Nox at the end', () => {
    for (const { want } of of(['rival'])) expect(want % 2).toBe(1);
  });

  it.each(ballStages)('level $stage: the lantern never lights up the whole answer', (level) => {
    for (const seed of SEEDS)
      for (const task of openRound(level, seeded(seed)))
        for (const more of [false, true]) {
          const { places } = helpFor(startPlay(task), more);
          if (task.kind === 'partner') expect(places).toHaveLength(1);
          else if (task.kind === 'third') {
            expect(places.length).toBeGreaterThan(1);
            expect(places.length).toBeLessThan(task.field.length);
          } else expect(places.length).toBeLessThanOrEqual(2);
        }
  });
});
