import { describe, expect, it } from 'vite-plus/test';
import { TestBed } from '@angular/core/testing';
import { DEMO_TASKS, demoFrame, demoSteps } from './weaver-demo';
import {
  allThreaded,
  clothOf,
  slotsOf,
  stairsOf,
  type Progress,
  type WeaverFrame,
} from './weaver-frame';
import { frameRects, loomFor, placeRibbon, placeStairs, tallestStep } from './weaver-layout';
import { answersOf, type Task } from './weaver-tasks';
import { drawing, WeaverScene } from './weaver-scene';

const progress = (more: Partial<Progress> = {}): Progress => ({
  filled: 0,
  opened: false,
  size: 1,
  solved: false,
  light: false,
  ...more,
});
const beads = (task: Task, more: Partial<Progress> = {}) =>
  slotsOf(task, progress(more)).slots.map((slot) => slot.bead ?? slot.number ?? slot.peg);

describe('what the loom shows', () => {
  it('leaves the pegs open that the child threads, and marks the next one', () => {
    const task = DEMO_TASKS.next;
    expect(beads(task)).toEqual(['berry', 'shell', 'berry', 'shell', 'next', 'open']);
    expect(beads(task, { filled: 1 }).slice(4)).toEqual(['berry', 'next']);
    expect(allThreaded(task, 1)).toBe(false);
    expect(allThreaded(task, 2)).toBe(true);
  });

  it('shows the wrong bead, then its empty peg, then the ribbon mended', () => {
    const task = DEMO_TASKS.mend;
    expect(beads(task)[3]).toBe('leaf');
    expect(beads(task, { opened: true })[3]).toBe('next');
    expect(beads(task, { opened: true, filled: 1 })[3]).toBe('star');
  });

  it('never shows the asked bead of a far place before it is found', () => {
    const task = DEMO_TASKS.place;
    const before = slotsOf(task, progress());
    expect(before.gapAfter).toBe(5);
    expect(before.slots[before.slots.length - 1]).toMatchObject({ place: 10, peg: 'next' });
    const after = slotsOf(task, progress({ filled: 1, solved: true }));
    expect(after.gapAfter).toBeNull();
    expect(after.slots).toHaveLength(10);
    expect(after.slots[9].bead).toBe(answersOf(task)[0]);
  });

  it('keeps the tiles of a far step unknown until they are named', () => {
    const task: Task = {
      kind: 'tall',
      start: 2,
      step: 3,
      shown: 3,
      target: 6,
      options: [17, 14, 12],
    };
    const { stairs } = stairsOf(task, progress());
    expect(stairs.map((stair) => stair.tiles)).toEqual([2, 5, 8, null]);
    const proof = stairsOf(task, progress({ filled: 1, solved: true })).stairs;
    expect(proof.map((stair) => stair.tiles)).toEqual([2, 5, 8, 11, 14, 17]);
  });

  it('grows the blanket by one row per finished turn', () => {
    const tasks = [DEMO_TASKS.next, DEMO_TASKS.build, DEMO_TASKS.rule];
    expect(clothOf(tasks, 1, false)).toHaveLength(1);
    expect(clothOf(tasks, 1, true)).toHaveLength(2);
  });
});

describe('the flat loom', () => {
  const phone = loomFor(366, 430);

  it('draws what the frame says', () => {
    const steps = demoSteps('piece');
    const piece = drawing(demoFrame('piece', steps[2]), phone);
    expect(piece.beads).toHaveLength(12);
    expect(piece.frames.length).toBeGreaterThan(0);
    expect(drawing(demoFrame('piece', steps[steps.length - 1]), phone).frames).toEqual([]);
    expect(drawing(demoFrame('mirror', demoSteps('mirror')[0]), phone).mirror).not.toBeNull();
    const stairs = drawing(demoFrame('build', demoSteps('build')[0]), phone);
    expect(stairs.tiles).toHaveLength(1 + 3 + 5 + 5);
    expect(stairs.rows).toEqual([]);
  });

  it('renders as decoration only', () => {
    const fixture = TestBed.createComponent(WeaverScene);
    fixture.componentRef.setInput('frame', demoFrame('rule', demoSteps('rule')[0]));
    fixture.detectChanges();
    const svg = (fixture.nativeElement as HTMLElement).querySelector('svg')!;
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect([...svg.querySelectorAll('text')].map((node) => node.textContent?.trim())).toEqual([
      '2',
      '5',
      '8',
      '11',
    ]);
  });
});

describe('the frame and the stairs on the loom', () => {
  it('keeps a short ribbon in one line on a phone unless its beads are tapped', () => {
    const phone = loomFor(366, 430);
    expect(placeRibbon(phone, 7, { kind: 'next' }).bands).toHaveLength(1);
    expect(placeRibbon(phone, 7, { kind: 'mend' }).bands).toHaveLength(2);
    expect(placeRibbon(phone, 7, { kind: 'mend' }).pitch * phone.scale).toBeGreaterThanOrEqual(44);
  });

  it('puts one box round the piece in every row it lies in', () => {
    const place = placeRibbon(loomFor(366, 430), 12, { kind: 'piece' });
    expect(frameRects(place, 0, 4)).toHaveLength(1);
    const wrapped = frameRects(place, 4, 8);
    expect(wrapped).toHaveLength(2);
    expect(wrapped[0].x).toBeGreaterThan(wrapped[1].x);
    expect(wrapped[0].width).toBeCloseTo(place.pitch * 1.98);
  });

  it('keeps its scale while a step is built, whatever the child tries', () => {
    const at = (tiles: number) =>
      tallestStep([
        { tiles: 2, mine: false },
        { tiles: 5, mine: false },
        { tiles: 8, mine: false },
        { tiles, mine: true },
      ]);
    expect(at(8)).toBe(at(11));
    expect(at(14)).toBeGreaterThanOrEqual(14);
    const { wide, rise } = placeStairs(loomFor(1156, 498), 4, at(8));
    expect(wide).toBeGreaterThan(rise);
  });
});

describe('the yarn basket in the wind', () => {
  const demo = demoFrame('next', demoSteps('next')[0]!);
  const withWind = (more: Partial<WeaverFrame>): WeaverFrame => ({ ...demo, ...more });
  const calm = drawing(withWind({}), loomFor(750, 380));
  const windy = drawing(withWind({ timer: 0.5 }), loomFor(750, 380));
  const spilled = drawing(withWind({ timer: 0, gone: true }), loomFor(750, 380));

  it('stands by the loom only while the wind is on', () => {
    expect(calm.yarn).toBeNull();
    expect(windy.yarn).toMatchObject({ spilled: false });
  });

  it('is tipped by the gust and stands again once the ribbon is woven', () => {
    expect(spilled.yarn).toMatchObject({ spilled: true });
    expect(spilled.yarn!.balls).toHaveLength(5);
    const done = drawing(withWind({ timer: 0, gone: true, solved: true }), loomFor(750, 380));
    expect(done.yarn).toMatchObject({ spilled: false });
  });
});
