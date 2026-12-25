import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { helpFor, letGo, startPlay } from './nuts-game';
import { placesIn, rollAll } from './nuts-machine';
import { answerOf, solutions, solved } from './nuts-solver';
import { builds, type NutStage, nutStage, nutStages, openRound, passed } from './nuts-stages';

const SEEDS = Array.from({ length: 40 }, (_, n) => n * 31 + 5);
const rounds = (level: NutStage) => SEEDS.map((seed) => openRound(level, seeded(seed)));
/** The first task on every machine. */
const machines = (level: NutStage) =>
  rounds(level).flatMap((tasks) => tasks.filter(({ stays }) => !stays));
const watching = nutStages.filter((level) => !builds(level));
const building = nutStages.filter(builds);

describe('The levels', () => {
  it('finds a level by its id', () => {
    expect(nutStage('nuts-9')?.kind).toBe('sort');
    expect(nutStage('nuts-15')).toBeUndefined();
    expect(nutStage(null)).toBeUndefined();
  });

  it.each(nutStages)('level $stage: a round has what the level promises', (level) => {
    for (const tasks of rounds(level)) {
      expect(tasks).toHaveLength(level.tasks);
      tasks.forEach((task, n) => {
        expect(task.stays).toBe(n % level.row > 0);
        expect(task.nuts).toHaveLength(level.nuts);
        expect(task.parts).toHaveLength(placesIn(level.rows));
      });
    }
  });

  it.each(nutStages)('level $stage: works out, and is not done before it starts', (level) => {
    for (const task of machines(level)) {
      const play = startPlay(task);
      expect(letGo(play).run.good).toBe(false);
      expect(letGo(solved(play)).run.good).toBe(true);
    }
  });

  it.each(watching)('level $stage: the answer is not always the same place', (level) => {
    const answers = machines(level).map((task) => answerOf(startPlay(task)));
    const most = Math.max(...answers.map((one) => answers.filter((other) => other === one).length));
    expect(most / answers.length).toBeLessThan(0.55);
    expect(new Set(answers).size).toBeGreaterThanOrEqual(3);
  });

  it.each(watching)('level $stage: never twice the same answer on two machines', (level) => {
    for (const tasks of rounds(level)) {
      if (level.row > 1 || level.nuts > 1) continue;
      const answers = tasks.map((task) => answerOf(startPlay(task)));
      answers.slice(1).forEach((one, n) => expect(one).not.toBe(answers[n]));
    }
  });

  it.each(building)('level $stage: the parts of the tray are enough and few ways work', (level) => {
    for (const task of machines(level)) {
      const many = [...solutions(startPlay(task))];
      expect(many.length).toBeGreaterThan(0);
      // With several nuts it often does not matter which way a switch leads first.
      const either = 2 ** task.tray.switch;
      expect(many.length / either).toBeLessThanOrEqual(level.kind === 'lead' ? 12 : 10);
      const parts = Object.values(task.tray).reduce((sum, n) => sum + n, 0);
      expect(parts).toBeGreaterThanOrEqual(2);
      expect(parts).toBeLessThanOrEqual(level.open[1]);
    }
  });

  it.each(building)('level $stage: nothing screwed on stands beside the way', (level) => {
    for (const task of machines(level)) {
      const { rolls } = rollAll(task.rows, solved(startPlay(task)).parts, task.nuts.length);
      const fixed = task.parts.flatMap((part, place) => (part ? [place] : []));
      expect(fixed.length).toBeLessThanOrEqual(passed(rolls).size + 3);
    }
  });

  it('needs a switch where the nuts have to part', () => {
    for (const level of building.filter(({ switches: [least] }) => least > 0))
      for (const task of machines(level)) expect(task.tray.switch).toBeGreaterThan(0);
  });

  it('asks for a number that only one place gets', () => {
    for (const level of nutStages.filter(({ kind }) => kind === 'count'))
      for (const task of machines(level)) {
        const good = Array.from(
          { length: task.rows + 1 },
          (_, spot) => letGo({ ...startPlay(task), spot }).run.good,
        );
        expect(good.filter(Boolean)).toHaveLength(1);
      }
  });

  it('the lantern never lights up the last part before the squirrel', () => {
    for (const level of nutStages.filter(({ kind }) => kind === 'catch'))
      for (const task of machines(level)) {
        const { places } = helpFor(startPlay(task), true);
        const { rolls } = rollAll(task.rows, task.parts, task.nuts.length);
        expect(places).not.toContain(rolls[task.gold]!.steps.at(-1)!.place);
      }
  });
});
