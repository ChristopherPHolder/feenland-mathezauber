import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import {
  type CalendarDate,
  daysInMonth,
  MONTHS,
  monthsOf,
  neverExists,
  weekdayOf,
} from './calendar-dates';
import {
  type Answer,
  calendarStage,
  calendarStages,
  createGuests,
  dateAnswer,
  doorsOf,
  makeTask,
  MAX_COMEBACKS,
  meaningOf,
  type OwnDay,
  rowsOf,
  type Task,
  withComeback,
} from './calendar-tasks';

const ROUNDS = 150;
const DAY = 86_400_000;

// The platform's own calendar, in UTC: the tasks are checked against it, not against themselves.
const utc = ({ year, month, day }: CalendarDate) => Date.UTC(year, month - 1, day);
const weekday = (date: CalendarDate) => new Date(utc(date)).getUTCDay() || 7;
const plus = (date: CalendarDate, days: number): Answer => {
  const to = new Date(utc(date) + days * DAY);
  return `d${to.getUTCFullYear()}-${to.getUTCMonth() + 1}-${to.getUTCDate()}`;
};
const length = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();
const real = ({ year, month, day }: CalendarDate) => day >= 1 && day <= length(year, month);
const dateIn = (answer: Answer): CalendarDate => {
  const meaning = meaningOf(answer);
  if (meaning.is !== 'date') throw new Error(answer);
  return meaning.date;
};
const ring = (n: number, size: number) => ((((n - 1) % size) + size) % size) + 1;

/** Every right answer to a question, worked out from what it says. */
function solve(task: Task): Answer[] {
  const { said, back, page } = task;
  const by = (said.n ?? 0) * (back ? -1 : 1);
  switch (task.kind) {
    case 'near':
    case 'days':
    case 'weeks':
      return [`w${ring(said.weekday! + by, 7)}`];
    case 'nearBack':
      return [`w${ring(said.weekday! - by, 7)}`];
    case 'next':
      return [`m${ring(said.month! + by, 12)}`];
    case 'sign':
      return [`m${task.asked!}`];
    case 'nth':
      return [`m${said.nth!}`];
    case 'place':
      return [`p${said.month!}`];
    case 'three':
      return monthsOf(said.season!).map((month): Answer => `m${month}`);
    case 'seasonNext': {
      const order = ['spring', 'summer', 'autumn', 'winter'] as const;
      return [`s-${order[(order.indexOf(said.season!) + (back ? 3 : 1)) % 4]!}`];
    }
    case 'seasonIn': {
      const names = ['winter', 'spring', 'summer', 'autumn'] as const;
      return [`s-${names[Math.floor((said.month! % 12) / 3)]!}`];
    }
    case 'long':
      return [`n${said.month === 2 ? 28 : length(2001, said.month!)}`];
    case 'withDays':
      return MONTHS.filter((month) => length(2001, month) === said.n).map(
        (month): Answer => `m${month}`,
      );
    case 'shortest':
      return ['m2'];
    case 'door':
      return [dateAnswer(said.date!)];
    case 'weekday':
      return [`w${weekday(said.date!)}`];
    case 'nthDay': {
      const all = days(page!).filter((date) => weekday(date) === said.weekday);
      return [dateAnswer(all[said.nth! - 1]!)];
    }
    case 'lastDay': {
      const all = days(page!).filter((date) => weekday(date) === said.weekday);
      return [dateAnswer(all.at(-1)!)];
    }
    case 'weekLater':
      return [plus(said.date!, by * 7)];
    case 'after':
    case 'over':
    case 'overDate':
      return [plus(said.date!, by)];
    case 'sleeps':
    case 'overSleeps':
      return [`n${(utc(said.to!) - utc(said.date!)) / DAY}`];
    case 'fake':
      return task.cards.filter((card) => !real(dateIn(card)));
    case 'monthEnd': {
      const own = task.cards
        .map(dateIn)
        .filter((date) => date.day === length(date.year, date.month));
      return own.map(dateAnswer);
    }
  }
}
const days = ({ year, month }: { year: number; month: number }) =>
  Array.from({ length: length(year, month) }, (_, at) => ({
    year,
    month: month as CalendarDate['month'],
    day: at + 1,
  }));

function eachRound(check: (tasks: readonly Task[], stage: number, seed: number) => void) {
  for (const stage of calendarStages)
    for (let seed = 1; seed <= ROUNDS; seed++)
      check(createGuests(stage, seeded(seed * 31 + stage.stage)).tasks, stage.stage, seed);
}

describe('the questions of the Calendar House', () => {
  it('are true: every right answer is the one the platform finds, and no other', () => {
    let checked = 0;
    eachRound((tasks) => {
      for (const task of tasks) {
        checked++;
        expect([...task.right].sort(), task.key).toEqual(solve(task).sort());
        expect(task.all, task.key).toBe(task.kind === 'three');
      }
    });
    expect(checked).toBeGreaterThan(10_000);
  });

  it('never ask the same twice in a round, not even in a second chance', () => {
    for (const stage of calendarStages)
      for (let seed = 1; seed <= ROUNDS; seed++) {
        const random = seeded(seed * 7 + stage.stage);
        let guests = createGuests(stage, random);
        // Any two of the six come back; a third one does not.
        for (const by of [0, 1 + (seed % 5), 1 + ((seed + 1) % 5)])
          guests = withComeback(stage, guests, (Math.floor(seed / 5) + by) % 6, random);
        const keys = guests.tasks.map(({ key }) => key);
        expect(new Set(keys).size, `${stage.stage}/${seed}: ${keys.join('\n')}`).toBe(keys.length);
        expect(keys).toHaveLength(stage.orders.length + MAX_COMEBACKS);
      }
  });

  it('offer cards that differ, with the right one among them and never two right ones', () => {
    eachRound((tasks) => {
      for (const task of tasks) {
        if (task.tap !== 'cards') {
          expect(task.cards).toEqual([]);
          continue;
        }
        expect(new Set(task.cards).size, task.key).toBe(task.cards.length);
        expect(task.cards.length, task.key).toBeGreaterThanOrEqual(3);
        expect(task.cards.length, task.key).toBeLessThanOrEqual(4);
        expect(task.cards.filter((card) => task.right.includes(card))).toHaveLength(1);
      }
    });
  });

  it('can be answered with what is on the screen', () => {
    eachRound((tasks) => {
      for (const task of tasks) {
        const { page, board, start, end, right, tap } = task;
        expect(!!page, task.key).toBe(board === 'page');
        if (!page) continue;
        const doors = doorsOf(page);
        const answers = doors.map(({ answer }) => answer);
        // What the question names stands on the page, and so does the door that is looked for.
        for (const date of [start, end]) if (date) expect(answers).toContain(dateAnswer(date));
        if (tap === 'doors') for (const answer of right) expect(answers).toContain(answer);
        // Every week keeps a number to count on from.
        for (let row = 0; row < rowsOf(doors); row++)
          expect(
            doors.some((door) => door.row === row && !page.blank.includes(door.answer)),
            `${task.key} row ${row}`,
          ).toBe(true);
        expect(page.blank.every((answer) => answers.includes(answer))).toBe(true);
      }
    });
  });

  it('keep the sign that is needed and take down the one that is asked for', () => {
    eachRound((tasks) => {
      for (const { kind, unsigned, said, right, asked, cards } of tasks) {
        if (kind === 'next') {
          expect(unsigned).not.toContain(said.month);
          expect(right.every((one) => unsigned.includes(Number(one.slice(1)) as 1))).toBe(true);
        } else if (kind === 'sign') {
          expect(unsigned).toContain(asked);
          // No card is a month whose sign can be seen elsewhere, and a neighbour's sign is there.
          for (const card of cards) expect(unsigned).toContain(Number(card.slice(1)));
          expect([asked! - 1, asked! + 1].some((one) => !unsigned.includes(one as 1))).toBe(true);
        } else expect(unsigned).toEqual([]);
      }
    });
  });

  it('count on the way to the answer as it is counted by hand', () => {
    eachRound((tasks) => {
      for (const { kind, hops, right, said, back, start, end, board, page } of tasks) {
        if (page && board === 'page') {
          // After the end of a month the page turns, and the counting goes on over there.
          const shown = kind === 'overDate' ? doorsOf({ ...page, turn: true }) : doorsOf(page);
          for (const { at } of hops) expect(shown.map(({ answer }) => answer)).toContain(at);
        }
        if (kind === 'after' || kind === 'over' || kind === 'weekLater') {
          expect(hops.at(-1)!.at).toBe(right[0]);
          expect(hops.at(-1)!.n).toBe(kind === 'weekLater' ? said.n! * 7 : said.n);
        }
        if (kind === 'sleeps' || kind === 'overSleeps') {
          expect(hops.at(-1)).toEqual({ at: dateAnswer(end!), n: Number(right[0]!.slice(1)) });
          // The day it starts on is not counted.
          expect(hops.map(({ at }) => at)).not.toContain(dateAnswer(start!));
        }
        if (kind === 'near' || kind === 'days' || kind === 'weeks') {
          expect(hops.at(-1)).toEqual({ at: right[0], n: said.n });
          expect(new Set(hops.map(({ at }) => at)).size).toBe(hops.length);
          expect(back).toBe(back && kind !== 'weeks');
        }
      }
    });
  });

  it('offer the slips children really make', () => {
    eachRound((tasks) => {
      for (const { kind, right, cards, said } of tasks) {
        const n = Number(right[0]!.slice(1));
        // The day it starts on counted too.
        if (kind === 'sleeps' || kind === 'overSleeps') expect(cards).toContain(`n${n + 1}`);
        // Counted on past the end of the month: the 33rd of April.
        if (kind === 'overDate')
          expect(
            cards.map(dateIn).some((date) => !real(date) && date.month === said.date!.month),
          ).toBe(true);
        if (kind === 'fake') {
          // A true 31st lies beside it, so "31" alone gives nothing away.
          expect(cards.map(dateIn).some((date) => date.day === 31 && real(date))).toBe(true);
          expect(neverExists(dateIn(right[0]!).month, dateIn(right[0]!).day)).toBe(true);
        }
      }
    });
  });

  it('never ask about the 29th of February without its page', () => {
    eachRound((tasks) => {
      for (const { kind, cards } of tasks)
        if (kind === 'fake' || kind === 'monthEnd')
          for (const { month, day } of cards.map(dateIn))
            expect(month === 2 && day === 29).toBe(false);
    });
  });

  it('get harder as the level promises', () => {
    const seen = (stage: number) =>
      Array.from({ length: ROUNDS }, (_, seed) =>
        createGuests(calendarStage(`calendar-${stage}`)!, seeded(seed + 900)),
      ).flatMap(({ tasks }) => tasks);
    for (const { said } of seen(1)) expect(said.n).toBeLessThanOrEqual(2);
    for (const { said } of seen(2)) expect(said.n).toBeLessThan(7);
    for (const { said } of seen(3)) expect(said.n).toBeGreaterThanOrEqual(7);
    // The ring closes: every round of the months goes over the end of the year.
    for (let seed = 0; seed < 60; seed++) {
      const { tasks } = createGuests(calendarStage('calendar-4')!, seeded(seed));
      const over = tasks.filter(({ kind, said, back }) => {
        const to = kind === 'next' ? said.month! + said.n! * (back ? -1 : 1) : 6;
        return to < 1 || to > 12;
      });
      expect(over.length).toBeGreaterThanOrEqual(2);
    }
    // Winter lies at both ends of the year, and it is always the feast's question.
    for (let seed = 0; seed < 30; seed++)
      expect(
        createGuests(calendarStage('calendar-6')!, seeded(seed)).tasks.at(-1)!.said.season,
      ).toBe('winter');
    // Fewer and fewer numbers; from the second visitor on the wanted door has none.
    for (let seed = 0; seed < 60; seed++) {
      const { tasks } = createGuests(calendarStage('calendar-8')!, seeded(seed));
      expect(tasks[0]!.page!.blank).toEqual([]);
      expect(tasks.at(-1)!.page!.blank.length).toBeGreaterThan(tasks[1]!.page!.blank.length);
    }
    // Inside a month until level 11, over its end in level 12.
    const crosses = ({ said, right, kind }: Task) =>
      (said.to ?? (kind === 'after' || kind.startsWith('over') ? dateIn(right[0]!) : said.date))!
        .month !== said.date!.month;
    expect(seen(11).some(crosses)).toBe(false);
    expect(seen(12).every(crosses)).toBe(true);
    // The feast has a bit of everything.
    expect(new Set(seen(14).map(({ kind }) => kind)).size).toBe(7);
  });

  it('puts a second chance of the same kind just before the feast, twice at most', () => {
    const stage = calendarStage('calendar-11')!;
    const first = createGuests(stage, seeded(4));
    const once = withComeback(stage, first, 1, seeded(5));
    expect(once.tasks).toHaveLength(8);
    expect(once.comebackOf).toEqual([null, null, null, null, null, null, 1, null]);
    expect(once.tasks[6]!.kind).toBe(first.tasks[1]!.kind);
    expect(once.tasks[6]!.visitor).toBe(first.tasks[1]!.visitor);
    expect(once.tasks[7]).toBe(first.tasks[6]);
    // A second chance does not come back, and neither does the feast.
    expect(withComeback(stage, once, 6, seeded(6))).toEqual(once);
    expect(withComeback(stage, once, 7, seeded(6))).toEqual(once);
  });

  it('asks about the child’s own day once, in a year that has it', () => {
    const own: OwnDay[] = [{ kind: 'birthday', month: 2, day: 29 }];
    for (const id of ['calendar-8', 'calendar-9'])
      for (let seed = 0; seed < 40; seed++) {
        const { tasks } = createGuests(calendarStage(id)!, seeded(seed), own);
        const mine = tasks.filter((task) => task.own);
        expect(mine).toHaveLength(1);
        expect(mine[0]!.said.date).toMatchObject({ month: 2, day: 29 });
        expect(real(mine[0]!.said.date!)).toBe(true);
        expect(mine[0]!.right).toEqual(solve(mine[0]!));
      }
    // A broken save asks about nothing.
    const { tasks } = createGuests(calendarStage('calendar-8')!, seeded(1), [
      { kind: 'family', month: 4, day: 31 },
    ]);
    expect(tasks.some((task) => task.own)).toBe(false);
  });

  it('makes a door of the page for every order, whatever the dice say', () => {
    for (const { orders } of calendarStages)
      for (const [slot, order] of orders.entries())
        for (const roll of [0, 0.5, 0.999999]) {
          const task = makeTask(() => roll, order, slot, 'mole');
          expect(task.right.length).toBeGreaterThan(0);
        }
  });
});

describe('the page of a month', () => {
  it('has a door for every day, under its weekday', () => {
    for (let year = 2001; year <= 2040; year++)
      for (const month of MONTHS) {
        const doors = doorsOf({ year, month, turn: false });
        expect(doors).toHaveLength(daysInMonth(year, month));
        for (const { date, column } of doors) expect(column + 1).toBe(weekday(date));
        expect(rowsOf(doors)).toBeGreaterThanOrEqual(4);
        expect(rowsOf(doors)).toBeLessThanOrEqual(6);
      }
  });

  it('turns from one month to the next without a gap in the week', () => {
    for (let year = 2001; year <= 2012; year++)
      for (const month of MONTHS) {
        const doors = doorsOf({ year, month, turn: true });
        expect(doors).toHaveLength(28);
        doors.forEach(({ date, column, next, answer }, at) => {
          expect(column + 1).toBe(weekdayOf(date));
          expect(next).toBe(date.month !== month);
          if (at) expect(answer).toBe(plus(doors[at - 1]!.date, 1));
        });
        const own = doors.filter(({ next }) => !next);
        expect(own.at(-1)!.date.day).toBe(length(year, month));
        expect(own.length).toBeGreaterThanOrEqual(8);
        expect(doors.length - own.length).toBeGreaterThanOrEqual(14);
      }
  });
});
