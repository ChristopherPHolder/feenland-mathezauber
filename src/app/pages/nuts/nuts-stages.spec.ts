import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { helpFor, letGo, startPlay } from './nuts-game';
import { placesIn, rollAll, turnings, waysTo } from './nuts-machine';
import { answerOf, numbers, repairs, solutions, solved } from './nuts-solver';
import {
  builds,
  type NutStage,
  nutStage,
  nutStages,
  openRound,
  passed,
  watches,
} from './nuts-stages';

const SEEDS = Array.from({ length: 40 }, (_, n) => n * 31 + 5);
const rounds = (level: NutStage) => SEEDS.map((seed) => openRound(level, seeded(seed)));
/** The first task on every machine. */
const machines = (level: NutStage) =>
  rounds(level).flatMap((tasks) => tasks.filter(({ stays }) => !stays));
const watching = nutStages.filter(watches);
const building = nutStages.filter((level) => builds(level) && level.kind !== 'fix');
const only = (stage: number) => machines(nutStages.find((one) => one.stage === stage)!);

describe('The levels', () => {
  it('finds a level by its id', () => {
    expect(nutStage('nuts-9')?.kind).toBe('sort');
    expect(nutStage('nuts-21')).toBeUndefined();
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

  it('15: a mushroom is on the way of the golden nut, and it matters', () => {
    let matters = 0;
    for (const task of only(15)) {
      const [{ steps, lands }] = rollAll(task.rows, task.parts, 1).rolls as [
        ReturnType<typeof rollAll>['rolls'][number],
      ];
      expect(steps.some(({ place }) => task.parts[place]!.id === 'mushroom')).toBe(true);
      const straight = task.parts.map((part) =>
        part?.id === 'mushroom' ? ({ id: 'cross', way: 1 } as const) : part,
      );
      if (rollAll(task.rows, straight, 1).rolls[0]!.lands !== lands) matters++;
    }
    expect(matters / only(15).length).toBeGreaterThan(0.6);
  });

  it('16: the owls leave one way or two, and nobody rolls into them who knows it', () => {
    for (const task of only(16)) {
      const owls = new Set(task.parts.flatMap((part, n) => (part?.id === 'owl' ? [n] : [])));
      expect(owls.size).toBeGreaterThanOrEqual(2);
      const lands = task.baskets.findIndex(Boolean);
      const ways = waysTo(task.rows, owls, lands);
      expect([1, 2]).toContain(ways);
      expect([...solutions(startPlay(task))]).toHaveLength(ways);
    }
  });

  it('17: needs exactly the turns there are, and other ways that work are right too', () => {
    const level = nutStage('nuts-17')!;
    let several = 0;
    for (const tasks of rounds(level))
      tasks.forEach((task, n) => {
        expect(task.turns).toBe(level.turns[n]);
        const lands = task.baskets.findIndex(Boolean);
        for (let fewer = 0; fewer < task.turns; fewer++)
          for (const one of turnings(task.rows, task.parts, fewer))
            expect(one.lands).not.toBe(lands);
        const many = [...repairs(startPlay(task))];
        expect(many.length).toBeGreaterThan(0);
        expect(many.length).toBeLessThanOrEqual(task.turns + 1);
        for (const play of many) expect(play.turned).toHaveLength(task.turns);
        if (many.length > 1) several++;
      });
    expect(several).toBeGreaterThan(0);
  });

  it('18: one of the four nuts comes out elsewhere because of the rope', () => {
    for (const task of only(18)) {
      expect(task.parts.filter((part) => part?.id === 'twin')).toHaveLength(2);
      const apart = task.parts.map((part) =>
        part?.id === 'twin' ? ({ ...part, id: 'switch' } as const) : part,
      );
      const [lands, alone] = [task.parts, apart].map((parts) =>
        rollAll(task.rows, parts, 4).rolls.map((roll) => roll.lands),
      );
      expect(lands).not.toEqual(alone);
    }
  });

  it('19: only one row of nuts works, and it is hardly ever the same', () => {
    const rows = only(19).map((task) => {
      const { nuts } = solved(startPlay(task));
      expect(nuts).toEqual(task.nuts);
      expect(new Set(nuts).size).toBe(3);
      // Two different nuts that change places go wrong.
      for (let k = 1; k < nuts.length; k++) {
        if (nuts[k] === nuts[k - 1]) continue;
        const other = nuts.map((nut, n) => (n === k ? nuts[k - 1]! : n === k - 1 ? nuts[k]! : nut));
        expect(letGo({ ...startPlay(task), nuts: other }).run.good).toBe(false);
      }
      return nuts.join();
    });
    expect(new Set(rows).size).toBeGreaterThan(20);
  });

  it('20: more nuts than the basket says, but not all of them', () => {
    const answers = only(20).map((task) => {
      const good = [...numbers(startPlay(task))].map(({ nuts }) => nuts.length);
      const want = task.shares.find(Boolean)!;
      expect(good.length).toBeGreaterThan(0);
      expect(good).not.toContain(want);
      expect(good).not.toContain(task.nuts.length);
      return good[0]!;
    });
    expect(new Set(answers).size).toBeGreaterThanOrEqual(3);
  });

  it('never points at the answer in the new levels either', () => {
    for (const task of only(19)) {
      const [play, nut] = [startPlay(task), 0];
      const help = helpFor(play, true);
      const { rolls } = rollAll(task.rows, task.parts, 1);
      expect(help).toMatchObject({ nut, basket: null });
      expect(help.places).not.toContain(rolls[0]!.steps.at(-1)!.place);
    }
    for (const task of only(17)) expect(helpFor(startPlay(task), true).basket).toBeNull();
  });
});
