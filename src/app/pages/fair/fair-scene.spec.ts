import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { partArt } from './fair-art';
import { DEMO_TASKS, demoFrame, demoSteps } from './fair-demo';
import type { FairFrame } from './fair-frame';
import { builtOf, NO_WORK, QUIET, stallView, workFor, type Work } from './fair-frames';
import { AWNING_BULBS, stallFor } from './fair-layout';
import { fairStages } from './fair-stages';
import { drawing, FairScene } from './fair-scene';
import {
  allCombos,
  answerOf,
  createRound,
  drawFrom,
  isRow,
  sameCombo,
  type Task,
} from './fair-tasks';
import { bagSize } from './fair-things';
import { wishSigns } from './fair-wish';

const frameOf = (task: Task, work: Partial<Work> = {}): FairFrame => ({
  ...QUIET,
  ...stallView(task, { ...workFor(task), ...work }),
  guests: [{ guest: 'fox', has: 'question' }],
});
/** Every task of a few rounds of every level. */
const tasks = fairStages.flatMap((stage) =>
  [1, 2, 3, 4, 5, 6].flatMap((seed) => createRound(stage, seeded(seed * 97 + stage.stage)).tasks),
);

describe('what the stall shows', () => {
  it('shows nothing of the draws before the turn is solved', () => {
    for (const task of tasks) {
      const work = workFor(task);
      const draws = drawFrom(
        task,
        10,
        work.fields,
        builtOf(task, { ...work, bag: { red: 1, blue: 1, yellow: 1, green: 1 } }),
      );
      expect(frameOf(task, { draws, shown: 10 }).tally).toBeNull();
    }
  });

  it('counts only the draws that have been seen', () => {
    const task = DEMO_TASKS.more;
    const draws = drawFrom(task, 10, [], builtOf(task, NO_WORK), seeded(4));
    for (const shown of [0, 1, 7, 10]) {
      const tally = frameOf(task, { solved: true, draws, shown }).tally!;
      expect(tally.total).toBe(shown);
      expect(tally.bars.reduce((sum, bar) => sum + bar.count, 0)).toBe(shown);
    }
  });

  it('gives an open shelf the same places whatever is asked, and never marks them', () => {
    const open = tasks.filter((task) => task.kind === 'ways' && task.open);
    expect(open.length).toBeGreaterThan(3);
    const places = new Set(open.map((task) => frameOf(task).ways!.shelf.length));
    expect(places.size).toBe(1);
    for (const task of open) expect(frameOf(task).ways!.marked).toBe(false);
  });

  it('keeps the ways hidden behind the menu until their number is named', () => {
    for (const task of tasks.filter(({ kind }) => kind === 'count')) {
      expect(frameOf(task).ways).toMatchObject({ menu: true, shelf: [] });
      expect(frameOf(task, { solved: true }).ways!.shelf).toHaveLength(answerOf(task) as number);
    }
  });
});

describe('the wish in pictures', () => {
  it('never shows a combination that is still to be found when others lie there', () => {
    let seen = 0;
    for (const task of tasks) {
      if (task.kind !== 'ways' || isRow(task) || task.bans?.length || !task.given.length) continue;
      seen++;
      const arts = wishSigns(task).flatMap((sign) => (sign.art ? [JSON.stringify(sign.art)] : []));
      const shown = allCombos(task).filter((combo) =>
        combo.every((choice, n) => JSON.stringify(partArt(task.parts[n][choice])) === arts[n]),
      );
      expect(shown).toHaveLength(1);
      expect(task.given.some((combo) => sameCombo(combo, shown[0]))).toBe(true);
    }
    expect(seen).toBeGreaterThan(5);
  });

  it('asks without the answer', () => {
    for (const task of tasks) {
      const signs = wishSigns(task);
      expect(signs.length).toBeGreaterThan(1);
      if (task.kind === 'count')
        expect(signs.map((sign) => sign.text)).not.toContain(`${answerOf(task)}`);
      if (['more', 'spin', 'dice', 'faces'].includes(task.kind)) expect(signs[1].text).toBe('?');
      if (task.kind === 'sure')
        expect(signs.map((sign) => sign.text)).not.toContain(`${answerOf(task)}`);
    }
  });
});

describe('the flat stall', () => {
  const phone = stallFor(366, 434);

  it('draws what the frame says', () => {
    const bags = drawing(frameOf(DEMO_TASKS.bags), phone);
    expect(bags.props.filter(({ key }) => key.startsWith('bag'))).toHaveLength(2);
    const dice = drawing(frameOf(DEMO_TASKS.dice), phone);
    expect(dice.props.filter(({ key }) => key.startsWith('die'))).toHaveLength(2);
    const shelf = drawing(frameOf(DEMO_TASKS.ways), phone);
    expect(shelf.props.filter(({ key }) => key.startsWith('shelf'))).toHaveLength(2);
    expect(shelf.props.filter(({ key }) => key.startsWith('empty'))).toHaveLength(2);
    expect(shelf.props.some(({ key }) => key === 'hand')).toBe(true);
    const lit = drawing({ ...frameOf(DEMO_TASKS.word), lit: ['tent'] }, phone).park;
    expect(lit.filter(({ look }) => look === 'lit').map(({ key }) => key)).toEqual(['tent']);
    expect(lit).toHaveLength(20);
  });

  it('hangs the lantern only when it sets the pace, and dims it as time goes', () => {
    const frame = frameOf(DEMO_TASKS.word);
    expect(drawing(frame, phone).lantern).toBeNull();
    const timed = { ...frame, timed: true };
    const full = drawing({ ...timed, timer: 1 }, phone).lantern!.flame;
    const low = drawing({ ...timed, timer: 0.1 }, phone).lantern!.flame;
    expect(low).toBeLessThan(full);
    expect(drawing({ ...timed, timer: 0, gone: true }, phone).lantern!.flame).toBe(0);
  });

  it('puts the string lights out one after another, and all on again for a right answer', () => {
    const frame = frameOf(DEMO_TASKS.word);
    expect(drawing(frame, phone)).toMatchObject({ bulbs: [], dusk: 0 });
    const timed = { ...frame, timed: true };
    const burning = (more: Partial<typeof timed>) =>
      drawing({ ...timed, ...more }, phone).bulbs.filter(({ on }) => on).length;
    expect(burning({ timer: 1 })).toBe(AWNING_BULBS);
    expect(burning({ timer: 0.5 })).toBe(12);
    // The last one hangs in the middle, and burns until the time is up.
    const last = drawing({ ...timed, timer: 0.01 }, phone).bulbs;
    expect(last.flatMap(({ on }, n) => (on ? [n] : []))).toEqual([(AWNING_BULBS - 1) / 2]);
    expect(burning({ timer: 0, gone: true })).toBe(0);
    expect(burning({ timer: null, solved: true })).toBe(AWNING_BULBS);
  });

  it('shows on the page, hidden from screen readers', () => {
    const fixture = TestBed.createComponent(FairScene);
    const steps = demoSteps('word');
    fixture.componentRef.setInput('frame', demoFrame('word', steps[steps.length - 1]));
    fixture.detectChanges();
    const svg = (fixture.nativeElement as HTMLElement).querySelector('svg')!;
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.querySelectorAll('path, circle').length).toBeGreaterThan(80);
    const { bag } = DEMO_TASKS.word as Extract<Task, { kind: 'word' }>;
    expect(bagSize(bag)).toBeGreaterThan(0);
  });
});
