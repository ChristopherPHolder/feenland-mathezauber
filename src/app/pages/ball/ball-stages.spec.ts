import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { helpFor, startPlay } from './ball-game';
import { ballStage, ballStages, openRound, refill } from './ball-stages';
import {
  FEATURES,
  fits,
  keyOf,
  matchOf,
  spreadOf,
  type Trio,
  triosIn,
  type Wing,
} from './ball-wings';

const SEEDS = Array.from({ length: 40 }, (_, n) => n * 37 + 3);
const of = (kinds: readonly string[]) => ballStages.filter(({ kind }) => kinds.includes(kind));

describe('The levels', () => {
  it('finds a level by its id', () => {
    expect(ballStage('ball-10')?.kind).toBe('rival');
    expect(ballStage('ball-15')).toBeUndefined();
    expect(ballStage(null)).toBeUndefined();
  });

  it.each(ballStages)(
    'level $stage: nobody is there twice, and only its features differ',
    (level) => {
      for (const seed of SEEDS)
        for (const task of openRound(level, seeded(seed))) {
          const all = [...(task.pair ?? []), ...task.field];
          expect(task.field).toHaveLength(level.field);
          expect(new Set(task.field.map(keyOf)).size).toBe(task.field.length);
          FEATURES.slice(level.features).forEach((_, n) =>
            expect(new Set(all.map((wing) => wing[level.features + n])).size).toBe(1),
          );
        }
    },
  );

  it.each(of(['third']))(
    'level $stage: one fits, and every feature has to be looked at',
    (level) => {
      for (const seed of SEEDS)
        for (const { pair, field, features } of openRound(level, seeded(seed))) {
          const trio = (one: Wing) => [...pair!, one] as unknown as Trio;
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

  it('a rival can be beaten: whoever sees every trio has more than Nox at the end', () => {
    for (const { want } of of(['rival'])) expect(want % 2).toBe(1);
  });

  it.each(ballStages)('level $stage: the lantern never lights up the whole answer', (level) => {
    for (const seed of SEEDS)
      for (const task of openRound(level, seeded(seed)))
        for (const more of [false, true]) {
          const { places } = helpFor(startPlay(task), more);
          if (task.pair) {
            expect(places.length).toBeGreaterThan(1);
            expect(places.length).toBeLessThan(task.field.length);
          } else expect(places.length).toBeLessThanOrEqual(2);
        }
  });
});
