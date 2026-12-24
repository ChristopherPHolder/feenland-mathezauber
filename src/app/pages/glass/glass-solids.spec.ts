import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { type WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { locales } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { recordedRounds } from '../../testing/recorded-rounds';
import { Glass } from './glass';
import { glassStage } from './glass-levels';
import { type GlassMessageKey, glassText, glassTranslations } from './glass-messages';
import { GlassScores } from './glass-scores';
import { createCommission, type Task } from './glass-tasks';
import { FLAT_IDS, SOLID_IDS, type SolidId } from './solid-shapes';
import { RIDDLES, type SolidTask } from './solid-tasks';
import { solidWords } from './solid-words';

/** What a child knows, told apart from the game's own geometry. */
const PARTS: Partial<Record<SolidId, Record<string, number>>> = {
  cube: { corner: 8, edge: 12, face: 6 },
  bar: { corner: 8, edge: 12, face: 6 },
  brick: { corner: 8, edge: 12, face: 6 },
  pyramid: { corner: 5, edge: 8, face: 5 },
};
const ROLLS: readonly string[] = ['cylinder', 'cone', 'sphere'];
const FLAT: readonly string[] = FLAT_IDS;

interface Internals {
  round: WritableSignal<{
    tasks: readonly Task[];
    again: readonly boolean[];
    index: number;
    firstTries: number;
    slips: number;
    complete: boolean;
    work: { solid: { step: number; lit: readonly number[]; tried: readonly SolidId[] } };
  }>;
  startWork(task: Task): unknown;
}

function setup(id: string) {
  TestBed.configureTestingModule({
    imports: [Glass],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(Glass);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const game = fixture.componentInstance as unknown as Internals;
  const all = (selector: string) => [...el.querySelectorAll<HTMLButtonElement>(selector)];
  const click = (selector: string) => {
    const button = el.querySelector<HTMLButtonElement>(selector);
    if (!button) throw new Error(`No ${selector}`);
    button.click();
    fixture.detectChanges();
  };
  const play = {
    fixture,
    el,
    game,
    all,
    click,
    task: () => game.round().tasks[game.round().index] as SolidTask,
    work: () => game.round().work.solid,
    text: (selector: string) => el.querySelector(selector)?.textContent?.trim() ?? '',
    start: () => click('.start-dock button'),
    /** The guide says what hops: on the board or under it. */
    guide: () => el.querySelector('app-solid-board')!.getAttribute('data-guide'),
  };
  return play;
}
type Play = ReturnType<typeof setup>;

function useTasks(play: Play, tasks: readonly Task[]) {
  play.game.round.update((round) => ({
    ...round,
    tasks,
    again: tasks.map(() => false),
    work: play.game.startWork(tasks[0]!) as typeof round.work,
  }));
  play.fixture.detectChanges();
}

const crateFor = (rule: string, thing: string) =>
  FLAT.includes(thing) && rule !== 'roll'
    ? 'flat'
    : rule === 'flat'
      ? 'solid'
      : ROLLS.includes(thing)
        ? 'rolls'
        : 'stays';

/** Lights all parts of the asked kind with the buttons on the screen, turning the glass. */
function lightAll(play: Play, total: number) {
  for (let turn = 0; turn < 8 && play.work().lit.length < total; turn++) {
    for (;;) {
      const dark = play.all('.part:not(.lit)')[0];
      if (!dark) break;
      dark.click();
      play.fixture.detectChanges();
    }
    play.click(turn === 3 ? '.tip-button' : '.right-button');
  }
  expect(play.work().lit).toHaveLength(total);
}

/** Which solids on the shelf are right, by a table of its own. */
function shelfAnswers(task: SolidTask): readonly SolidId[] {
  if (task.kind === 'print') {
    const { shape } = task.print;
    const owners: Record<string, readonly SolidId[]> = {
      square: ['cube', 'bar', 'pyramid'],
      circle: ['cylinder', 'cone'],
      triangle: ['pyramid'],
      rectangle: ['bar', 'brick'],
    };
    return task.solids.filter((id) => owners[shape]!.includes(id));
  }
  if (task.kind !== 'riddle') return [];
  const [name] = Object.entries(RIDDLES).find(([, riddles]) => riddles.includes(task.clues))!;
  return task.solids.filter((id) => id === name || (name === 'cuboid' && /^b(ar|rick)$/.test(id)));
}

/** Answers the task in front with the buttons on the screen. */
function solve(play: Play) {
  const task = play.task();
  switch (task.kind) {
    case 'sort':
      for (const thing of task.things)
        play.click(`.crate[data-crate="${crateFor(task.rule, thing)}"]`);
      break;
    case 'light':
      for (const part of task.parts) {
        const total = PARTS[task.solid]![part]!;
        if (task.choices) {
          play
            .all('.number')
            .find((button) => button.textContent!.trim() === String(total))!
            .click();
          play.fixture.detectChanges();
        } else {
          lightAll(play, total);
          play.click('.commit');
        }
      }
      break;
    default: {
      for (const id of shelfAnswers(task)) {
        play.click(`.shelf-cell[data-solid="${id}"]`);
        if (task.kind === 'print' && !task.all) break;
      }
      if (task.kind === 'print' && task.all) play.click('.commit');
    }
  }
  expect(play.el.querySelector('.next-button')).not.toBeNull();
}

/** Gives one wrong answer. */
function miss(play: Play) {
  const task = play.task();
  if (task.kind === 'sort') {
    const right = crateFor(task.rule, task.things[0]!);
    play.click(`.crate:not([data-crate="${right}"])`);
  } else if (task.kind === 'light') {
    if (!task.choices) return play.click('.commit');
    const total = PARTS[task.solid]![task.parts[0]!]!;
    play
      .all('.number')
      .find((button) => button.textContent!.trim() !== String(total))!
      .click();
    play.fixture.detectChanges();
  } else {
    const right = shelfAnswers(task);
    play.click(`.shelf-cell[data-solid="${task.solids.find((id) => !right.includes(id))}"]`);
  }
}

describe('the glass solids in the workshop', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    sessionStorage.clear();
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each([14, 15, 16, 17, 18])('plays a whole round of level %i to three stars', (level) => {
    const rounds = recordedRounds();
    const play = setup(`glass-${level}`);
    expect(play.el.textContent).toContain(glassText('en', `tip${level}` as GlassMessageKey));
    expect(play.el.querySelector('app-solid-demo')).not.toBeNull();
    play.start();
    const { length } = play.game.round().tasks;
    expect(play.all('.slot')).toHaveLength(length);
    for (let n = 0; n < length; n++) {
      solve(play);
      play.click('.next-button');
    }
    expect(play.el.querySelector('.stars')!.getAttribute('aria-label')).toBe('3 of 3 stars');
    expect(rounds()).toEqual([
      { levelId: `glass-${level}`, stars: 3, correct: length, mistakes: 0 },
    ]);
    expect(TestBed.inject(ProgressService).progress().mastered).toContain(`glass-${level}`);
    expect(
      TestBed.inject(GlassScores)
        .gallery()
        .map(({ level: id, art }) => [id, art.kind]),
    ).toEqual([[`glass-${level}`, 'solid']]);
  });

  it.each([14, 15, 16, 17, 18])('brings a missed order of level %i back as another', (level) => {
    const play = setup(`glass-${level}`);
    play.start();
    const first = play.task();
    const { length } = play.game.round().tasks;
    miss(play);
    expect(play.text('.hint')).toContain(glassTranslations.en.hintLead);
    // After a wrong answer nothing rings the choices that are left.
    expect(['crates', 'shelf', 'parts', 'commit', 'numbers']).not.toContain(play.guide());
    solve(play);
    expect(play.game.round().firstTries).toBe(0);
    expect(play.all('.slot')).toHaveLength(length + 1);
    for (let n = 1; n < length; n++) {
      play.click('.next-button');
      solve(play);
      if (n < length - 1) continue;
      // The second go comes right before the showpiece.
      expect(play.text('.banner')).toContain(glassTranslations.en.solidEncore);
      const again = play.task();
      expect(again.kind).toBe(first.kind);
      expect(again).not.toEqual(first);
    }
    play.click('.next-button');
    solve(play);
    // Only first tries count: the second go adds none.
    expect(play.game.round().firstTries).toBe(length - 1);
    play.click('.next-button');
    expect(play.game.round().complete).toBe(true);
  });

  it('brings a missed showpiece back right after it', () => {
    const play = setup('glass-16');
    play.start();
    const tasks = play.game.round().tasks.slice(-2);
    useTasks(play, tasks);
    solve(play);
    play.click('.next-button');
    miss(play);
    solve(play);
    play.click('.next-button');
    expect(play.game.round().complete).toBe(false);
    expect(play.task()).not.toEqual(tasks[1]);
    solve(play);
    play.click('.next-button');
    expect(play.game.round().complete).toBe(true);
  });

  it('tells a screen reader what is asked and in view, and never the answer', () => {
    const play = setup('glass-15');
    play.start();
    const cube: SolidTask = {
      kind: 'light',
      solid: 'cube',
      parts: ['corner'],
      marks: true,
      choices: null,
    };
    useTasks(play, [cube, cube]);
    expect(play.text('.ask')).toBe(glassTranslations.en.askLight_corner);
    expect(play.el.querySelector('.solid-surface')!.getAttribute('aria-label')).toContain('Cube');
    const labels = () => play.all('.part').map((part) => part.getAttribute('aria-label'));
    expect(labels()).toHaveLength(7);
    expect(labels()[0]).toBe('Corner in view, number 1: dark');
    play.click('.part');
    expect(labels()[0]).toBe('Corner in view, number 1: glowing, 1');
    expect(play.text('.status')).toBe('Corners glowing: 1');
    play.click('.right-button');
    expect(play.text('.status')).toMatch(/^Turned\. In view: 7, still dark: 6\.$/);
    for (const button of play.all('app-solid-board button, app-solid-panel button'))
      expect(button.getAttribute('aria-label') || button.textContent!.trim()).toBeTruthy();
    play.click('.commit');
    expect(play.text('.hint')).not.toMatch(/\d/);
  });

  it('lights a part with the keyboard right after a drag, whose own click counts for nothing', () => {
    const play = setup('glass-15');
    play.start();
    const surface = play.el.querySelector<HTMLElement>('.solid-surface')!;
    const pointer = (target: EventTarget, type: string, clientX: number) => {
      target.dispatchEvent(
        Object.assign(new MouseEvent(type, { bubbles: true, clientX, clientY: 100 }), {
          pointerId: 1,
        }),
      );
      play.fixture.detectChanges();
    };
    pointer(surface, 'pointerdown', 100);
    pointer(document, 'pointermove', 180);
    pointer(document, 'pointerup', 180);
    const click = (detail: number) => {
      play.all('.part')[0]!.dispatchEvent(new MouseEvent('click', { bubbles: true, detail }));
      play.fixture.detectChanges();
    };
    click(1);
    expect(play.work().lit).toHaveLength(0);
    click(0);
    expect(play.work().lit).toHaveLength(1);
  });

  it('names the face a wrong solid holds up, for a child who does not see it', () => {
    const play = setup('glass-16');
    play.start();
    const print = { shape: 'square', w: 1, h: 1 } as const;
    const task: SolidTask = {
      kind: 'print',
      print,
      solids: ['cube', 'cylinder', 'sphere'],
      all: false,
    };
    useTasks(play, [task, task]);
    expect(play.el.querySelector('app-solid-board .shelf')!.getAttribute('aria-label')).toBe(
      glassTranslations.en.print_square,
    );
    play.click('.shelf-cell[data-solid="cylinder"]');
    expect(play.text('.hint .sr-only')).toBe('The cylinder: Circle.');
    expect(
      play.el.querySelector('.shelf-cell[data-solid="cylinder"]')!.getAttribute('aria-label'),
    ).toBe('Cylinder, does not fit');
  });

  it.each(locales)('has every text of the solids in %s, with nothing left to fill in', (locale) => {
    const table = glassTranslations[locale] as Record<string, string>;
    const english = glassTranslations.en as Record<string, string>;
    const slots = (text: string) => [...new Set(text.match(/\{\w+\}/g))].sort();
    for (const [key, text] of Object.entries(english)) {
      expect(table[key]?.trim(), key).toBeTruthy();
      expect(slots(table[key]!), key).toEqual(slots(text));
    }
    const words = solidWords(locale);
    const said = [
      ...SOLID_IDS.flatMap((id) => [
        words.thing(id),
        words.exact(id),
        words.the(id),
        words.The(id),
      ]),
      ...FLAT_IDS.map((id) => words.thing(id)),
      ...Object.values(RIDDLES)
        .flat(2)
        .map((clue) => words.clue(clue)),
      ...(['flat', 'solid'] as const).map((crate) => words.crate('flat', crate)),
      ...(['rolls', 'stays'] as const).map((crate) => words.crate('roll', crate)),
      ...(['flat', 'rolls', 'stays'] as const).map((crate) => words.crate('three', crate)),
    ];
    for (const text of said) expect(text).toMatch(/^[^{}]+$/);
    // Nothing falls back to English.
    if (locale !== 'en') expect(table['name_pyramid']).not.toBe(english['name_pyramid']);
  });

  it('gives the master one order of solids, before the showpiece', () => {
    for (let n = 0; n < 40; n++) {
      const kinds = createCommission(glassStage('glass-12')!).map((task) => task.kind);
      expect(kinds).toHaveLength(7);
      expect(kinds.filter((kind) => ['light', 'print', 'riddle'].includes(kind))).toHaveLength(1);
      expect(kinds.at(-1)).toBe('build');
    }
  });
});
