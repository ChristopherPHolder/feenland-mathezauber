import { describe, expect, it } from 'vite-plus/test';
import {
  AWAY_MS,
  expectedForm,
  FORM_CEILING,
  FORM_FLOOR,
  NO_FORM,
  planRace,
  RaceForm,
  RaceResult,
  readForm,
  recordForm,
  START_FORM,
} from './race-form';
import { HeatNumber, RaceLevel, raceTracks, stageFor } from './race-questions';

const stage = (level: RaceLevel, heat: HeatNumber) =>
  stageFor(
    raceTracks.find((entry) => entry.stage === level)!,
    heat,
  );
const PAR = 60_000;
/** A race that took `form` times par. */
const ran = (form: number, more: Partial<RaceResult> = {}): RaceResult => ({
  stage: { parMs: PAR, mode: 'race' },
  elapsedMs: form * PAR,
  longestWaitMs: 4000,
  won: true,
  auto: true,
  ...more,
});
const after = (form: RaceForm, key: string, ...results: RaceResult[]) =>
  results.reduce((current, result) => recordForm(current, key, result).form, form);

describe('race form', () => {
  it('plans for the reference child until a race has been run', () => {
    expect(expectedForm(NO_FORM, '1')).toBe(START_FORM);
    const plan = planRace(NO_FORM, '1', stage(1, 4));
    expect(plan.expectedMs).toBe(stage(1, 4).parMs);
    expect(plan.rivalMs).toBeGreaterThan(plan.expectedMs);
    expect(plan.capped).toBe(false);
    expect(plan.stretch).toBe(false);
  });

  it('takes the very first race as it is, then moves by at most 15% a race', () => {
    const first = recordForm(NO_FORM, '1', ran(0.6));
    expect(first.counted).toBe(true);
    expect(first.form.overall).toBeCloseTo(0.6);
    expect(first.form.tracks['1']).toMatchObject({ races: 1 });
    expect(first.form.tracks['1']!.form).toBeCloseTo(0.6);
    // A much slower race pulls both estimates up by the full step, no further.
    const slower = recordForm(first.form, '1', ran(1.4)).form;
    expect(slower.overall).toBeCloseTo(0.6 * 1.15);
    expect(slower.tracks['1']!.form).toBeCloseTo(0.6 * 1.15);
    // A much quicker one pulls them down by the full step.
    const quicker = recordForm(first.form, '1', ran(0.2)).form;
    expect(quicker.overall).toBeCloseTo(0.6 * 0.85);
    // A race close to the estimate moves it half of the way there.
    const near = recordForm(first.form, '1', ran(0.66)).form;
    expect(near.overall).toBeCloseTo(0.63);
    expect(near.tracks['1']!.form).toBeCloseTo(0.63);
  });

  it('follows a child who has changed within about three races', () => {
    let form = after(NO_FORM, '1', ran(0.9), ran(0.9), ran(0.9));
    for (let n = 0; n < 3; n++) form = after(form, '1', ran(0.58));
    expect(expectedForm(form, '1')).toBeLessThan(0.58 * 1.08);
    for (let n = 0; n < 3; n++) form = after(form, '1', ran(0.9));
    expect(expectedForm(form, '1')).toBeGreaterThan(0.9 * 0.92);
  });

  it('leaves out a race she walked away from', () => {
    const form = after(NO_FORM, '1', ran(0.8));
    const away = recordForm(form, '1', ran(2, { longestWaitMs: AWAY_MS + 100, won: false }));
    expect(away.counted).toBe(false);
    expect(away.personalBest).toBe(false);
    expect(away.form).toBe(form);
    // A long think that stays under the limit still counts.
    expect(recordForm(form, '1', ran(1, { longestWaitMs: AWAY_MS })).counted).toBe(true);
  });

  it('blends a track with the overall form by how often she has raced there', () => {
    const form: RaceForm = {
      overall: 1,
      ease: 0,
      tracks: {
        '2': { form: 0.6, races: 2 },
        '3': { form: 0.6, races: 6 },
        '4': { form: 0.6, races: 1 },
      },
    };
    // A track she has never run uses the overall form: par already allows for its maths.
    expect(expectedForm(form, '11')).toBe(1);
    expect(expectedForm(form, '4')).toBeCloseTo(0.6 / 3 + 2 / 3);
    expect(expectedForm(form, '2')).toBeCloseTo(0.8);
    expect(expectedForm(form, '3')).toBeCloseTo(0.6 * 0.75 + 0.25);
  });

  it('starts a new track from the overall form and learns the track from there', () => {
    const form = after(NO_FORM, '1', ran(0.6), ran(0.6));
    const next = recordForm(form, '7', ran(0.66)).form;
    expect(next.tracks['7']).toMatchObject({ races: 1 });
    expect(next.tracks['7']!.form).toBeCloseTo(0.63);
    expect(next.tracks['1']!.form).toBeCloseTo(0.6);
    expect(next.overall).toBeCloseTo(0.63);
  });

  it('sets the rival just behind her expected time, with more room for a child who takes her time', () => {
    const plan = (overall: number, heat: HeatNumber = 4, ease = 0) =>
      planRace({ overall, ease, tracks: {} }, '1', stage(1, heat));
    const par = stage(1, 4).parMs;
    expect(plan(0.6).expectedMs).toBe(Math.round(par * 0.6));
    const room = (overall: number) => plan(overall).rivalMs / plan(overall).expectedMs;
    // A quick, steady child gets rivals right on her own time; a slower one gets a few percent.
    expect(room(0.46)).toBeCloseTo(0.96, 2);
    expect(room(0.88)).toBeCloseTo(1.07, 2);
    expect(room(1.5)).toBeCloseTo(1.07, 2);
    expect(room(0.67)).toBeGreaterThan(room(0.46));
    expect(room(0.67)).toBeLessThan(room(0.88));
    // A cup final must be won outright, so its rival is a little slower still.
    const final = (overall: number) => plan(overall, 6).rivalMs / plan(overall, 6).expectedMs;
    expect(final(0.88) - room(0.88)).toBeCloseTo(0.06, 2);
    expect(final(0.46) - room(0.46)).toBeCloseTo(0.03, 2);
    // Storm is given the same time, and the shadow her own typical run made a touch quicker.
    expect(plan(0.88, 2).rivalMs / plan(0.88, 2).expectedMs).toBeCloseTo(1.07, 2);
    expect(plan(0.88, 3).rivalMs / plan(0.88, 3).expectedMs).toBeCloseTo(0.98, 2);
  });

  it('never plans rivals for a child quicker than the ceiling, or slower than the floor', () => {
    const quick = planRace({ overall: 0.3, ease: 0, tracks: {} }, '1', stage(1, 4));
    expect(quick.capped).toBe(true);
    expect(quick.expectedMs).toBe(Math.round(stage(1, 4).parMs * FORM_FLOOR));
    const slow = planRace({ overall: 9, ease: 0, tracks: {} }, '1', stage(1, 4));
    expect(slow.capped).toBe(false);
    expect(slow.expectedMs).toBe(Math.round(stage(1, 4).parMs * FORM_CEILING));
  });

  it('eases the next races after a loss, clearly after two, and takes a little back per win', () => {
    const form = after(NO_FORM, '1', ran(0.9));
    expect(form.ease).toBeCloseTo(-0.01);
    const lost = after(form, '1', ran(0.9, { won: false }));
    expect(lost.ease).toBeCloseTo(0.025);
    const twice = after(lost, '1', ran(0.9, { won: false }));
    expect(twice.ease).toBeCloseTo(0.06);
    const rival = (current: RaceForm) => planRace(current, '1', stage(1, 4)).rivalMs;
    expect(rival(lost)).toBeGreaterThan(rival(form));
    expect(rival(twice) / rival(form)).toBeGreaterThan(1.06);
    expect(after(twice, '1', ran(0.9)).ease).toBeCloseTo(0.05);
    // It never runs away in either direction.
    let streak = form;
    for (let n = 0; n < 30; n++) streak = after(streak, '1', ran(0.9, { won: false }));
    expect(streak.ease).toBeCloseTo(0.2);
    for (let n = 0; n < 60; n++) streak = after(streak, '1', ran(0.9));
    expect(streak.ease).toBeCloseTo(-0.05);
  });

  it('does not slow the friends down for a lost shadow run or a race at a fixed pace', () => {
    const form = after(NO_FORM, '1', ran(0.9));
    const shadow = after(
      form,
      '1',
      ran(0.9, { won: false, stage: { parMs: PAR, mode: 'shadow' } }),
    );
    expect(shadow.ease).toBe(form.ease);
    const fixed = after(form, '1', ran(0.9, { won: false, auto: false }));
    expect(fixed.ease).toBe(form.ease);
    // Both still say how quick she is.
    expect(shadow.tracks['1']!.races).toBe(2);
    expect(fixed.tracks['1']!.races).toBe(2);
  });

  it('calls a personal best when she beats her best form on the track', () => {
    const first = recordForm(NO_FORM, '1', ran(0.8));
    // The first race on a track has nothing to beat.
    expect(first.personalBest).toBe(false);
    expect(first.form.tracks['1']!.best).toBeCloseTo(0.8);
    const slower = recordForm(first.form, '1', ran(0.85));
    expect(slower.personalBest).toBe(false);
    expect(slower.form.tracks['1']!.best).toBeCloseTo(0.8);
    const better = recordForm(slower.form, '1', ran(0.78, { won: false }));
    expect(better.personalBest).toBe(true);
    expect(better.form.tracks['1']!.best).toBeCloseTo(0.78);
    // Another track keeps its own best.
    expect(recordForm(better.form, '2', ran(0.5)).personalBest).toBe(false);
  });

  it('switches stretch sums on when she outruns rivals at their ceiling, and off again', () => {
    const quick: RaceForm = { overall: 0.4, ease: 0, tracks: { '1': { form: 0.4, races: 4 } } };
    expect(planRace(quick, '1', stage(1, 4)).capped).toBe(true);
    expect(planRace(quick, '1', stage(1, 4)).stretch).toBe(false);
    const on = after(quick, '1', ran(0.39, { capped: true }));
    expect(on.tracks['1']!.stretch).toBe(true);
    expect(planRace(on, '1', stage(1, 4)).stretch).toBe(true);
    // Only this track stretches.
    expect(planRace(on, '2', stage(2, 4)).stretch).toBe(false);
    // The harder sums slow her a little; they stay while she is near the ceiling and winning.
    const still = after(on, '1', ran(0.45, { capped: true }));
    expect(still.tracks['1']!.stretch).toBe(true);
    // A lost race switches them off, and so does drifting well off the ceiling.
    expect(after(still, '1', ran(0.45, { won: false })).tracks['1']!.stretch).toBeUndefined();
    const drifted = after(still, '1', ran(0.6), ran(0.6), ran(0.6));
    expect(drifted.tracks['1']!.stretch).toBeUndefined();
    // Winning below the ceiling is not enough: the rivals can still speed up for her.
    const midfield: RaceForm = { overall: 0.6, ease: 0, tracks: {} };
    expect(after(midfield, '1', ran(0.4, { capped: false })).tracks['1']!.stretch).toBeUndefined();
    // A fixed pace neither switches them on nor off.
    expect(after(quick, '1', ran(0.3, { auto: false })).tracks['1']!.stretch).toBeUndefined();
    expect(after(on, '1', ran(0.9, { auto: false, won: false })).tracks['1']!.stretch).toBe(true);
  });

  it('reads form back from a save and drops whatever is not sane', () => {
    const known = (key: string) => key === '1' || key === 'zr2-31';
    expect(readForm(undefined, known)).toEqual(NO_FORM);
    expect(readForm('fast', known)).toEqual(NO_FORM);
    expect(readForm({}, known)).toEqual(NO_FORM);
    const saved = after(NO_FORM, '1', ran(0.7), ran(0.72, { won: false }));
    expect(readForm(JSON.parse(JSON.stringify(saved)), known)).toEqual(saved);
    expect(
      readForm(
        {
          overall: 'quick',
          ease: 5,
          tracks: {
            '1': { form: 0.7, races: 2.9, best: -1, stretch: 'yes' },
            'zr2-31': { form: 0.9, races: 1, best: 0.9, stretch: true },
            '99': { form: 0.7, races: 2 },
            '7': { form: 0.7, races: 2 },
            bad: null,
          },
        },
        known,
      ),
    ).toEqual({
      ease: 0.2,
      tracks: {
        '1': { form: 0.7, races: 2 },
        'zr2-31': { form: 0.9, races: 1, best: 0.9, stretch: true },
      },
    });
    expect(readForm({ tracks: { '1': { form: 0, races: 1 } } }, known).tracks).toEqual({});
    expect(readForm({ tracks: { '1': { form: 99, races: 1 } } }, known).tracks['1']!.form).toBe(
      FORM_CEILING,
    );
    expect(readForm({ overall: Infinity, ease: NaN, tracks: [] }, known)).toEqual(NO_FORM);
  });
});
