import { describe, expect, it } from 'vite-plus/test';
import {
  answer,
  createRace,
  CUP_EASE,
  finishMarginMs,
  friends,
  Pace,
  playerPlace,
  racer,
  RacerId,
  RaceState,
  tick,
} from './race';
import { NO_FORM, planRace, RaceForm, recordForm } from './race-form';
import { HeatNumber, RaceLevel, raceTracks, stageFor } from './race-questions';

/**
 * A rough model of a child in the race, to tune the Auto pace: how long a sum takes her and how
 * often her first try is right. Think time is log-normal and scaled for the cup, because later
 * cups ask slower maths; after a slip she looks again for 0.6 s plus about a second.
 * `docs/games/unicorn-race-flow.md` quotes the numbers; run with BALANCE=1 to print the table.
 */
interface Child {
  readonly name: string;
  /** Seconds for a meadow-cup sum. */
  readonly think: number;
  /** First-try success. */
  readonly right: number;
}
const TAKES_HER_TIME: Child = { name: '6 s / 80%', think: 6, right: 0.8 };
const TYPICAL: Child = { name: '4 s / 85%', think: 4, right: 0.85 };
const QUICK: Child = { name: '2.5 s / 92%', think: 2.5, right: 0.92 };
const VERY_QUICK: Child = { name: '1.8 s / 95%', think: 1.8, right: 0.95 };
/** Quicker than the rivals ever get: she is the one stretch sums are for. */
const ACE: Child = { name: '1.3 s / 98%', think: 1.3, right: 0.98 };
const CHILDREN = [TAKES_HER_TIME, TYPICAL, QUICK, VERY_QUICK];
/** An easy and a hard track of the early cups, the castle's hard tables and the grand mix. */
const TRACKS: readonly RaceLevel[] = [1, 7, 11, 15];
const SPREAD = 0.35;
/** A stretch sum takes her about this much longer than the track's other sums. */
const STRETCH_THINK = 1.4;

type Random = () => number;
function seeded(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Run {
  readonly won: boolean;
  /** Seconds ahead of the best rival, negative when she lost. */
  readonly margin: number;
  readonly seconds: number;
  /** The friends in finishing order. */
  readonly order: readonly RacerId[];
  readonly form: RaceForm;
  readonly ms: number;
  readonly stretch: boolean;
}

function race(
  child: Child,
  level: RaceLevel,
  heat: HeatNumber,
  pace: Pace,
  form: RaceForm,
  bestMs: number | undefined,
  random: Random,
): Run {
  const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  const about = (mean: number) => mean * Math.exp(SPREAD * normal() - (SPREAD * SPREAD) / 2);
  const track = raceTracks.find((entry) => entry.stage === level)!;
  const stage = stageFor(track, heat);
  const plan = pace === 'auto' ? planRace(form, String(level), stage) : undefined;
  const slower = 1 / (CUP_EASE[stage.cup] * (track.ease ?? 1));
  const think = () =>
    about(child.think * slower * (plan?.stretch && random() < 0.25 ? STRETCH_THINK : 1)) * 1000;
  let state: RaceState = createRace(pace, stage, bestMs, { rivalMs: plan?.rivalMs, random });
  let next = think();
  let again = false;
  while (!state.done && state.elapsedMs < 600_000) {
    state = tick(state, 100, random);
    if (state.done || state.elapsedMs < next) continue;
    const right: boolean = random() < (again ? Math.max(child.right, 0.9) : child.right);
    state = answer(state, right);
    again = !right;
    next = state.elapsedMs + (right ? think() : (0.6 + about(1)) * 1000);
  }
  const won = playerPlace(state) === 1;
  const marginMs = finishMarginMs(state);
  const order = friends
    .filter((id) => state.racers.some((current) => current.id === id))
    .sort((a, b) => {
      const [first, second] = [racer(state, a), racer(state, b)];
      return (
        (first.finishedAt ?? Infinity) - (second.finishedAt ?? Infinity) ||
        second.position - first.position
      );
    });
  const update = recordForm(form, String(level), {
    stage,
    elapsedMs: state.elapsedMs,
    longestWaitMs: state.longestWaitMs,
    won,
    auto: pace === 'auto',
    capped: plan?.capped,
  });
  return {
    won,
    margin: marginMs / 1000,
    seconds: state.elapsedMs / 1000,
    order,
    form: update.form,
    ms: state.elapsedMs,
    stretch: !!plan?.stretch,
  };
}

const median = (values: readonly number[]) =>
  values.length ? [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]! : NaN;
const share = (runs: readonly Run[], pick: (run: Run) => boolean) =>
  (100 * runs.filter(pick).length) / runs.length;
const summary = (runs: readonly Run[]) => ({
  wins: share(runs, (run) => run.won),
  winBy: median(runs.filter((run) => run.won).map((run) => run.margin)),
  loseBy: -median(runs.filter((run) => !run.won).map((run) => run.margin)),
  seconds: median(runs.map((run) => run.seconds)),
});

const WARM_UP: readonly HeatNumber[] = [1, 2, 3];
const HEATS: readonly HeatNumber[] = [1, 2, 3, 4, 5, 6];
/**
 * A child's races on one track: three to warm up, then every heat a few times over. Her form and
 * her best times carry from race to race, as the save keeps them.
 */
function career(child: Child, level: RaceLevel, pace: Pace, seed: number, rounds = 3) {
  const random = seeded(seed);
  const best: Partial<Record<HeatNumber, number>> = {};
  let form = NO_FORM;
  const runs: { level: RaceLevel; heat: HeatNumber; run: Run }[] = [];
  [...WARM_UP, ...Array.from({ length: rounds }, () => HEATS).flat()].forEach((heat, index) => {
    const run = race(child, level, heat, pace, form, best[heat], random);
    form = run.form;
    best[heat] = Math.min(best[heat] ?? Infinity, run.ms);
    if (index >= WARM_UP.length) runs.push({ level, heat, run });
  });
  return runs;
}

const CAREERS = process.env['BALANCE'] ? 200 : 60;
function careers(child: Child, pace: Pace = 'auto') {
  return TRACKS.flatMap((level) =>
    Array.from({ length: CAREERS }, (_, index) =>
      career(child, level, pace, level * 1000 + index * 7 + Math.round(child.think * 10)),
    ).flat(),
  );
}
const heatsOf = (runs: ReturnType<typeof careers>, heats: readonly HeatNumber[]) =>
  runs.filter((entry) => heats.includes(entry.heat)).map((entry) => entry.run);

describe('unicorn race balance (child model)', () => {
  const played = new Map(CHILDREN.map((child) => [child, careers(child)]));

  it.runIf(process.env['BALANCE'])('prints the table', { timeout: 120_000 }, () => {
    const row = (label: string, runs: readonly Run[]) => {
      const { wins, winBy, loseBy, seconds } = summary(runs);
      return `${label} ${wins.toFixed(0)}% +${winBy.toFixed(1)} s −${loseBy.toFixed(1)} s ${seconds.toFixed(0)} s`;
    };
    for (const pace of ['auto', 'normal', 'relaxed'] as const)
      for (const child of [...CHILDREN, ACE]) {
        const runs = (pace === 'auto' && played.get(child)) || careers(child, pace);
        console.log(
          [
            `${pace} ${child.name}`,
            row('races', heatsOf(runs, [1, 4])),
            row('chases', heatsOf(runs, [2, 5])),
            row('finals', heatsOf(runs, [6])),
            row('shadow', heatsOf(runs, [3])),
          ].join(' | '),
        );
        if (pace === 'auto')
          for (const level of TRACKS)
            console.log(
              `  track ${level}: ` +
                ([1, 4, 6] as const)
                  .map((heat) =>
                    row(
                      `heat ${heat}`,
                      heatsOf(
                        runs.filter((entry) => entry.level === level),
                        [heat],
                      ),
                    ),
                  )
                  .join(' | '),
            );
      }
  });

  it.each(CHILDREN)('lets a $name child win most ordinary races, but only just', (child) => {
    const { wins, winBy, loseBy } = summary(heatsOf(played.get(child)!, [1, 4]));
    expect(wins).toBeGreaterThanOrEqual(74);
    expect(wins).toBeLessThanOrEqual(82);
    expect(winBy).toBeGreaterThanOrEqual(1);
    expect(winBy).toBeLessThanOrEqual(5);
    expect(loseBy).toBeLessThan(5);
  });

  it.each(CHILDREN)('sets a cup final a little easier for a $name child', (child) => {
    const { wins, loseBy } = summary(heatsOf(played.get(child)!, [6]));
    expect(wins).toBeGreaterThanOrEqual(80);
    expect(wins).toBeLessThanOrEqual(90);
    expect(loseBy).toBeLessThan(5);
  });

  it.each(CHILDREN)('keeps a chase as close as a race for a $name child', (child) => {
    const { wins, winBy } = summary(heatsOf(played.get(child)!, [2, 5]));
    expect(wins).toBeGreaterThanOrEqual(72);
    expect(wins).toBeLessThanOrEqual(86);
    expect(winBy).toBeLessThanOrEqual(5.5);
  });

  it('is back on target three races after a child speeds up or has a bad day', () => {
    const after = (from: Child, to: Child) => {
      const runs: Run[] = [];
      for (let index = 0; index < 240; index++) {
        const random = seeded(9000 + index * 13);
        const level = TRACKS[index % TRACKS.length]!;
        let form = NO_FORM;
        for (let n = 0; n < 9; n++)
          form = race(from, level, 1, 'auto', form, undefined, random).form;
        for (let n = 0; n < 6; n++) {
          const run = race(to, level, n % 2 ? 4 : 1, 'auto', form, undefined, random);
          form = run.form;
          if (n >= 3) runs.push(run);
        }
      }
      return summary(runs);
    };
    const jump = after(TYPICAL, QUICK);
    if (process.env['BALANCE']) console.log('jump', jump, 'bad day', after(QUICK, TYPICAL));
    expect(jump.wins).toBeGreaterThanOrEqual(70);
    expect(jump.wins).toBeLessThanOrEqual(92);
    expect(jump.winBy).toBeLessThanOrEqual(5);
    const badDay = after(QUICK, TYPICAL);
    expect(badDay.wins).toBeGreaterThanOrEqual(65);
    expect(badDay.wins).toBeLessThanOrEqual(90);
    expect(badDay.loseBy).toBeLessThan(6);
  });

  it('starts a new hard track close to target after only easy ones', () => {
    for (const child of CHILDREN) {
      const first: Run[] = [];
      for (let index = 0; index < 300; index++) {
        const random = seeded(4000 + index * 17 + Math.round(child.think * 10));
        let form = NO_FORM;
        for (const heat of [1, 2, 3, 4, 5, 6, 1, 4] as const)
          form = race(child, 1, heat, 'auto', form, undefined, random).form;
        first.push(race(child, index % 2 ? 11 : 15, 1, 'auto', form, undefined, random));
      }
      const { wins, winBy, loseBy } = summary(first);
      if (process.env['BALANCE']) console.log('new track', child.name, wins, winBy, loseBy);
      expect(wins, child.name).toBeGreaterThanOrEqual(68);
      expect(winBy, child.name).toBeLessThanOrEqual(8);
      expect(loseBy, child.name).toBeLessThan(5);
    }
  });

  it('lets each friend be the best of the three about a third of the time', () => {
    for (const pace of ['auto', 'normal'] as const) {
      const runs = (pace === 'auto' ? played.get(TYPICAL)! : careers(TYPICAL, pace))
        .map((entry) => entry.run)
        .filter((run) => run.order.length === 3);
      for (const friend of friends) {
        const first = share(runs, (run) => run.order[0] === friend);
        expect(first, `${pace} ${friend}`).toBeGreaterThan(26);
        expect(first, `${pace} ${friend}`).toBeLessThan(41);
      }
      expect(new Set(runs.map((run) => run.order.join())).size).toBe(6);
    }
  });

  it('leaves the length of a race alone: about a minute for the typical child', () => {
    const runs = played.get(TYPICAL)!;
    for (const heat of HEATS) {
      const { seconds } = summary(heatsOf(runs, [heat]));
      expect(seconds, `heat ${heat}`).toBeGreaterThan(40);
      expect(seconds, `heat ${heat}`).toBeLessThan(90);
    }
  });

  it('gives the child who outruns the fastest rivals stretch sums, and she still wins', () => {
    const runs = careers(ACE).map((entry) => entry.run);
    expect(share(runs, (run) => run.stretch)).toBeGreaterThan(50);
    expect(summary(runs.filter((run) => run.stretch)).wins).toBeGreaterThan(60);
    // The four children the rivals can keep up with never see one.
    for (const child of [TAKES_HER_TIME, TYPICAL, QUICK])
      expect(
        share(
          played.get(child)!.map((entry) => entry.run),
          (run) => run.stretch,
        ),
      ).toBe(0);
  });

  it('keeps the first shadow run the hard heat: her own typical time takes a good race to beat', () => {
    for (const child of CHILDREN) {
      const first: Run[] = [];
      for (let index = 0; index < 300; index++) {
        const random = seeded(7000 + index * 19 + Math.round(child.think * 10));
        const level = TRACKS[index % TRACKS.length]!;
        let form = NO_FORM;
        for (const heat of [1, 2] as const)
          form = race(child, level, heat, 'auto', form, undefined, random).form;
        first.push(race(child, level, 3, 'auto', form, undefined, random));
      }
      const { wins } = summary(first);
      if (process.env['BALANCE']) console.log('first shadow', child.name, wins);
      expect(wins, child.name).toBeGreaterThan(25);
      expect(wins, child.name).toBeLessThan(60);
    }
  });

  it('leaves the fixed paces as lopsided as they were', () => {
    const quick = summary(heatsOf(careers(QUICK, 'normal'), [1, 4]));
    expect(quick.wins).toBeGreaterThan(97);
    expect(quick.winBy).toBeGreaterThan(15);
  });
});
