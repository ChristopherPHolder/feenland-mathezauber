import { seeded } from '../../core/random';
import { describe, expect, it } from 'vite-plus/test';
import {
  candleRange,
  checkSet,
  checkTyped,
  ClockItem,
  clockLevels,
  clockStage,
  clockStages,
  createRound,
  EVENTS,
  isMastered,
  parseClockPace,
  roundStars,
  shownTime,
  skyTime,
  startDial,
  timeChoices,
  turnCandleSeconds,
  turnPoints,
  untilMinutes,
  withRepeat,
} from './clock-levels';
import { at, digital, hourOf, minuteOf, sameOnDial, wrapDial } from './clock-time';

const item = (patch: Partial<ClockItem>): ClockItem => ({
  event: 'bakery',
  task: 'set',
  show: 'words',
  time: at(15, 30),
  step: 5,
  ...patch,
});

describe('clock levels', () => {
  it('has twenty levels in five topics, by difficulty, the tower master last', () => {
    expect(clockLevels.map((level) => level.id)).toEqual(
      [1, 2, 3, 4, 17, 5, 6, 7, 18, 8, 9, 10, 20, 11, 13, 19, 15, 14, 16, 12].map(
        (stage) => `clock-${stage}`,
      ),
    );
    expect(new Set(clockStages.map((stage) => stage.group)).size).toBe(5);
    expect(clockStage('clock-12')?.strict).toBe(true);
    expect(clockStage('clock-21')).toBeUndefined();
    expect(clockStage('gondola-1')).toBeUndefined();
  });

  it('builds rounds of eight events and the midnight bell, in the order of the day', () => {
    for (const stage of clockStages) {
      for (let seed = 1; seed <= 25; seed++) {
        const round = createRound(stage, seeded(seed));
        expect(round).toHaveLength(stage.turns);
        expect(round.at(-1)!.event).toBe('midnight');
        const events = round.slice(0, -1).map((turn) => turn.event);
        expect(new Set(events).size).toBe(events.length);
        const starts = events.map((id) => EVENTS.find((event) => event.id === id)!.from);
        expect(starts).toEqual([...starts].sort((a, b) => a - b));
      }
    }
  });

  it('keeps each event at a time of day that suits it', () => {
    for (const stage of clockStages) {
      for (const turn of createRound(stage, seeded(3))) {
        if (turn.event === 'midnight' || turn.task === 'until') continue;
        // Anyone may visit at any time of the day.
        if (turn.task === 'order') continue;
        const event = EVENTS.find((e) => e.id === turn.event)!;
        // An event that lasts begins at its time and ends later.
        const time = turn.task === 'set' && turn.length ? turn.start! : turn.time;
        expect(hourOf(time)).toBeGreaterThanOrEqual(event.from);
        expect(hourOf(time)).toBeLessThanOrEqual(event.to);
      }
    }
  });

  it('uses only the minute marks of each level', () => {
    const minutes = (id: string) =>
      Array.from({ length: 30 }, (_, seed) => createRound(clockStage(id)!, seeded(seed)))
        .flat()
        .map((turn) => minuteOf(turn.time));
    expect(new Set(minutes('clock-1'))).toEqual(new Set([0]));
    expect(new Set(minutes('clock-2'))).toEqual(new Set([0, 30]));
    expect(minutes('clock-3').every((m) => [15, 30, 45].includes(m))).toBe(true);
    expect(minutes('clock-5').every((m) => m % 5 === 0)).toBe(true);
    expect(minutes('clock-7').every((m) => m % 5 !== 0)).toBe(true);
  });

  it('never asks the same clock picture twice in a round', () => {
    for (const stage of clockStages)
      for (let seed = 1; seed <= 20; seed++) {
        const round = createRound(stage, seeded(seed));
        for (const [index, turn] of round.entries())
          for (const other of round.slice(index + 1))
            if (turn.task === other.task) expect(sameOnDial(turn.time, other.time)).toBe(false);
      }
  });

  it('never puts two events at the same time of day', () => {
    for (const stage of clockStages)
      for (let seed = 1; seed <= 40; seed++) {
        const times = createRound(stage, seeded(seed)).map((turn) => turn.time);
        expect(new Set(times).size).toBe(times.length);
      }
  });

  it('asks "how long" across the hour, so the first hop goes to the full hour', () => {
    for (let seed = 1; seed <= 40; seed++)
      for (const turn of createRound(clockStage('clock-11')!, seeded(seed))) {
        expect(turn.task).toBe('until');
        const minutes = untilMinutes(turn);
        expect(minutes % 5).toBe(0);
        expect(minutes).toBeGreaterThanOrEqual(15);
        expect(minutes).toBeLessThan(120);
        expect(minuteOf(turn.start!)).toBeGreaterThan(minuteOf(turn.time));
      }
  });

  it('starts "whole hours later" with the hands on the start time', () => {
    for (const turn of createRound(clockStage('clock-10')!, seeded(5))) {
      expect(turn.hours).toBeGreaterThanOrEqual(1);
      expect(wrapDial(turn.start! + turn.hours! * 60)).toBe(wrapDial(turn.time));
      expect(startDial(turn)).toBe(wrapDial(turn.start!));
    }
    expect(startDial(item({}))).toBe(0);
  });
});

describe('checking an answer', () => {
  it('tells a wrong hour from wrong minutes on the dial', () => {
    const turn = item({ time: at(15, 30) });
    expect(checkSet(turn, at(3, 30))).toBe('right');
    expect(checkSet(turn, at(4, 30))).toBe('hour');
    expect(checkSet(turn, at(3, 0))).toBe('minute');
    expect(checkSet(turn, at(6, 15))).toBe('both');
  });

  it('accepts 3:05 and 15:05 for a 12-hour clock, but only 15:05 on the 24-hour clock', () => {
    expect(checkTyped(item({ task: 'type', time: at(15, 5), show: 'digital' }), 3, 5)).toBe(
      'right',
    );
    expect(checkTyped(item({ task: 'type', time: at(15, 5), show: 'digital' }), 15, 5)).toBe(
      'right',
    );
    expect(checkTyped(item({ task: 'type', time: at(15, 5), show: 'digital24' }), 3, 5)).toBe(
      'hour',
    );
    expect(checkTyped(item({ task: 'type', time: at(0, 5), show: 'digital' }), 12, 5)).toBe(
      'right',
    );
    expect(checkTyped(item({ task: 'type', time: at(3, 5), show: 'digital' }), 3, 50)).toBe(
      'minute',
    );
  });

  it('offers three different times, the right one among them', () => {
    for (const stage of clockStages)
      for (let seed = 1; seed <= 20; seed++)
        for (const turn of createRound(stage, seeded(seed))) {
          if (turn.task !== 'pick') continue;
          const choices = timeChoices(turn, seeded(seed));
          expect(choices).toHaveLength(3);
          const format = turn.show === 'digital24' ? '24' : '12';
          const labels = choices.map((time) =>
            format === '24' ? digital(time, '24') : digital(wrapDial(time)),
          );
          expect(new Set(labels).size).toBe(3);
          expect(choices).toContain(turn.time);
        }
  });

  it('offers the other half of the day when reading morning or evening', () => {
    const turn = item({ task: 'pick', show: 'digital24', time: at(7, 0) });
    const labels = timeChoices(turn, seeded(1)).map((time) => digital(time, '24'));
    expect(labels).toContain('7:00');
    expect(labels).toContain('19:00');
  });

  it('keeps wrong choices to the minute words the level teaches', () => {
    const allowed: Record<string, readonly number[]> = {
      'clock-1': [0],
      'clock-2': [0, 30],
      'clock-3': [0, 15, 30, 45],
      'clock-4': [0, 15, 30, 45],
    };
    for (const [id, minutes] of Object.entries(allowed))
      for (let seed = 1; seed <= 30; seed++)
        for (const turn of createRound(clockStage(id)!, seeded(seed))) {
          if (turn.task !== 'pick') continue;
          for (const choice of timeChoices(turn, seeded(seed)))
            expect(minutes).toContain(minuteOf(choice));
        }
  });

  it('offers twelve o’clock at o’clock, the long hand read as the hour', () => {
    const turn = item({ task: 'pick', show: 'words', time: at(8), rule: 'hour' });
    for (let seed = 1; seed <= 10; seed++) {
      const labels = timeChoices(turn, seeded(seed)).map((time) => digital(wrapDial(time)));
      expect(labels).toContain('12:00');
      expect(labels.some((label) => label === '7:00' || label === '9:00')).toBe(true);
    }
  });

  it('offers the hour after for half past, the classic halb mix-up', () => {
    const turn = item({ task: 'pick', show: 'words', time: at(15, 30) });
    const labels = timeChoices(turn, seeded(2)).map((time) => digital(wrapDial(time)));
    expect(labels).toContain('4:30');
  });
});

describe('the mix-ups on offer', () => {
  /** How many of a level's picking turns offer a wrong choice of this kind, 0 … 1. */
  function share(id: string, show: ClockItem['show'], mixUp: (turn: ClockItem) => number | null) {
    let turns = 0;
    let offered = 0;
    for (let seed = 1; seed <= 200; seed++)
      for (const turn of createRound(clockStage(id)!, seeded(seed))) {
        const wrong = turn.task === 'pick' && turn.show === show ? mixUp(turn) : null;
        if (wrong === null) continue;
        turns++;
        const labels = timeChoices(turn, seeded(seed)).map((time) => time % (24 * 60));
        const same = (time: number) =>
          show === 'digital24' ? time === wrong : wrapDial(time) === wrapDial(wrong);
        if (labels.some(same)) offered++;
      }
    expect(turns).toBeGreaterThan(20);
    return offered / turns;
  }

  const halb = (turn: ClockItem) => (minuteOf(turn.time) === 30 ? turn.time + 60 : null);
  const swapped = (turn: ClockItem) => {
    const minute = minuteOf(turn.time);
    if (minute === 0 || minute === 30) return null;
    return at(minute / 5, (hourOf(turn.time) % 12) * 5);
  };
  const otherHalf = (turn: ClockItem) => (turn.time + 12 * 60) % (24 * 60);

  it('keeps the halb slip, swapped hands and the other half of the day on the master level', () => {
    expect(share('clock-12', 'words', halb)).toBe(1);
    expect(share('clock-12', 'digital', swapped)).toBeGreaterThan(0.3);
    expect(share('clock-12', 'digital24', otherHalf)).toBeGreaterThan(0.8);
  });

  it('offers swapped hands on about half of the five-minute times', () => {
    expect(share('clock-5', 'digital', swapped)).toBeGreaterThan(0.35);
    expect(share('clock-5', 'words', swapped)).toBeGreaterThan(0.35);
  });
});

describe('minutes to hours', () => {
  const stage = clockStage('clock-15')!;
  const rounds = Array.from({ length: 60 }, (_, seed) => createRound(stage, seeded(seed)));

  it('mixes its four kinds of turn and never asks a length twice', () => {
    for (const round of rounds) {
      const kinds = new Set(round.map((turn) => turn.ask ?? turn.task));
      expect(kinds).toEqual(new Set(['words', 'hours', 'minutes', 'set']));
      expect(new Set(round.map((turn) => turn.length)).size).toBe(round.length);
    }
  });

  it('only asks about things that last, and ends them before midnight', () => {
    for (const turn of rounds.flat()) {
      expect(['rooster', 'bakery', 'post']).not.toContain(turn.event);
      if (turn.task !== 'set') continue;
      expect(turn.time - turn.start!).toBe(turn.length);
      expect(turn.time).toBeLessThan(24 * 60);
      expect(startDial(turn)).toBe(wrapDial(turn.start!));
    }
  });

  it('winds every length from twelve', () => {
    const turn = rounds.flat().find((other) => other.task === 'length')!;
    expect(startDial(turn)).toBe(0);
  });
});

describe('one hand, a mirror, getting ready and a wrong clock', () => {
  const rounds = (id: string) =>
    Array.from({ length: 60 }, (_, seed) => createRound(clockStage(id)!, seeded(seed))).flat();

  it('offers times the short hand alone can tell apart: half an hour or more', () => {
    for (const [index, turn] of rounds('clock-17').entries()) {
      expect(turn.lone).toBe(true);
      for (const choice of timeChoices(turn, seeded(index))) {
        if (choice === turn.time) continue;
        const apart = Math.abs(wrapDial(choice) - wrapDial(turn.time));
        expect(Math.min(apart, 720 - apart)).toBeGreaterThanOrEqual(30);
      }
    }
  });

  it('offers what the clock says to a child who forgets the mirror', () => {
    for (const [index, turn] of rounds('clock-18').entries()) {
      expect(turn.mirror).toBe(true);
      const forgot = wrapDial(720 - wrapDial(turn.time));
      if (forgot === wrapDial(turn.time)) continue;
      expect(timeChoices(turn, seeded(index)).map(wrapDial)).toContain(forgot);
    }
  });

  it('winds back over the full hour to get ready, from the time of the event', () => {
    for (const turn of rounds('clock-19')) {
      expect(turn.time).toBe(turn.start! - turn.length!);
      expect(turn.length!).toBeGreaterThan(minuteOf(turn.start!));
      expect(turn.length! % 5).toBe(0);
      expect(startDial(turn)).toBe(wrapDial(turn.start!));
      expect(checkSet(turn, wrapDial(turn.start! + turn.length!))).not.toBe('right');
    }
  });

  it('shows a clock that is slow or fast, never one that is right', () => {
    const turns = rounds('clock-20');
    for (const turn of turns) {
      expect(wrapDial(turn.start! - turn.off!)).toBe(wrapDial(turn.time));
      expect(Math.abs(turn.off!)).toBeLessThanOrEqual(25);
      expect(sameOnDial(startDial(turn), turn.time)).toBe(false);
    }
    const slow = turns.filter((turn) => turn.off! < 0).length / turns.length;
    expect(slow).toBeGreaterThan(0.4);
    expect(slow).toBeLessThan(0.6);
  });
});

describe('repeats, points and stars', () => {
  it('puts a missed time back before the midnight bell, twice at most', () => {
    const round = createRound(clockStage('clock-1')!, seeded(1));
    const again = withRepeat(round, 2, 0)!;
    expect(again).toHaveLength(round.length + 1);
    expect(again.at(-2)).toBe(round[2]);
    expect(again.at(-1)!.event).toBe('midnight');
    expect(withRepeat(round, 2, 2)).toBeNull();
    expect(withRepeat(round, round.length - 1, 0)).toBeNull();
  });

  it('scores first tries, Golden Hour, the midnight bell and the candle', () => {
    const base = { firstTry: false, candle: false, golden: false, midnight: false, repeat: false };
    expect(turnPoints(base)).toBe(10);
    expect(turnPoints({ ...base, firstTry: true })).toBe(20);
    expect(turnPoints({ ...base, firstTry: true, golden: true })).toBe(40);
    expect(turnPoints({ ...base, firstTry: true, golden: true, midnight: true })).toBe(80);
    expect(turnPoints({ ...base, firstTry: true, candle: true })).toBe(35);
    expect(turnPoints({ ...base, repeat: true, candle: true })).toBe(5);
  });

  it('gives stars for first tries and needs three on the tower master', () => {
    expect(roundStars(9, 9)).toBe(3);
    expect(roundStars(7, 9)).toBe(3);
    expect(roundStars(5, 9)).toBe(2);
    expect(roundStars(4, 9)).toBe(1);
    expect(isMastered(clockStage('clock-1')!, 2)).toBe(true);
    expect(isMastered(clockStage('clock-12')!, 2)).toBe(false);
  });

  it('burns the candle per kind of turn: picking is quickest, building hops slowest', () => {
    expect(turnCandleSeconds('off', item({ task: 'pick' }))).toBe(0);
    expect(turnCandleSeconds('normal', item({ task: 'pick' }))).toBe(25);
    expect(turnCandleSeconds('normal', item({ task: 'set' }))).toBe(33);
    expect(turnCandleSeconds('normal', item({ task: 'set', hours: 2 }))).toBe(35);
    expect(turnCandleSeconds('normal', item({ task: 'type' }))).toBe(35);
    expect(turnCandleSeconds('normal', item({ task: 'until' }))).toBe(50);
    expect(turnCandleSeconds('normal', item({ task: 'length', ask: 'words' }))).toBe(25);
    expect(turnCandleSeconds('normal', item({ task: 'length', ask: 'hours' }))).toBe(35);
    expect(turnCandleSeconds('normal', item({ task: 'set', length: 90 }))).toBe(45);
    expect(turnCandleSeconds('normal', item({ task: 'order' }))).toBe(35);
    expect(candleRange('fast', clockStage('clock-1')!)).toEqual([15, 20]);
    expect(candleRange('fast', clockStage('clock-15')!)).toEqual([15, 27]);
    expect(candleRange('relaxed', clockStage('clock-11')!)).toEqual([80, 80]);
    expect(parseClockPace('fast')).toBe('fast');
    expect(parseClockPace('warp')).toBe('off');
  });

  it('counts back on "how long ago?", with the clock showing now', () => {
    for (let seed = 1; seed <= 30; seed++)
      for (const turn of createRound(clockStage('clock-13')!, seeded(seed))) {
        expect(turn.task).toBe('until');
        expect(turn.back).toBe(true);
        expect(shownTime(turn)).toBe(turn.time);
        expect(minuteOf(turn.time)).toBeGreaterThan(0);
        expect(minuteOf(turn.start!)).toBeGreaterThan(minuteOf(turn.time));
      }
  });

  it('asks 24-hour durations that end after noon, crossing 12:00 at lunch', () => {
    let crossed = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const round = createRound(clockStage('clock-14')!, seeded(seed));
      expect(round).toHaveLength(8);
      for (const turn of round) {
        expect(turn.show).toBe('digital24');
        expect(hourOf(turn.time)).toBeGreaterThanOrEqual(12);
        if (hourOf(turn.start!) < 12) crossed++;
      }
    }
    expect(crossed).toBeGreaterThan(10);
  });

  it('starts the sky in the half of the day nearer the event', () => {
    const rooster = item({ time: at(6, 15) });
    // From 12:00 a morning event shows the midday sky, not midnight.
    expect(skyTime(rooster, 0)).toBe(at(12));
    expect(skyTime(rooster, wrapDial(at(6, 15)))).toBe(at(6, 15));
    const fireworks = item({ time: at(19, 30) });
    expect(skyTime(fireworks, 0)).toBe(at(12));
    expect(skyTime(fireworks, wrapDial(at(19, 30)))).toBe(at(19, 30));
    const late = item({ time: at(22, 0) });
    expect(skyTime(late, wrapDial(at(23, 0)))).toBe(at(23));
  });
});
