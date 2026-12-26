import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { PlaytestStore } from '../../core/playtest-store';
import { ProgressService } from '../../core/progress';
import { GameMusic } from '../../shared/game-music';
import { Glass } from './glass';
import { FIRST_OUTLINES, FIRST_WINDOWS, outlineSolution } from './glass-designs';
import { Task } from './glass-tasks';
import { glassTranslations } from './glass-messages';
import { GlassScores } from './glass-scores';
import { cubeCount, parseTower, turnPose } from './glass-shapes';
import { recordedRounds } from '../../testing/recorded-rounds';

/** Moves time on in quarter seconds, letting the page and its effects catch up at each step. */
function step(fixture: ComponentFixture<unknown>, ms: number) {
  for (let t = 0; t < ms; t += 250) {
    vi.advanceTimersByTime(Math.min(250, ms - t));
    fixture.detectChanges();
  }
}

const en = glassTranslations.en;

interface Internals {
  round: WritableSignal<{ tasks: readonly Task[]; again: readonly boolean[]; work: unknown }>;
  startWork(task: Task): unknown;
  timer?: ReturnType<typeof setTimeout>;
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
  return fixture;
}

const el = (fixture: ComponentFixture<Glass>) => fixture.nativeElement as HTMLElement;
const music = (fixture: ComponentFixture<Glass>) => fixture.debugElement.injector.get(GameMusic);

function start(fixture: ComponentFixture<Glass>) {
  el(fixture).querySelector<HTMLButtonElement>('.start-dock button')!.click();
  fixture.detectChanges();
}

/** Puts known tasks into the commission, starting with the first. */
function useTasks(fixture: ComponentFixture<Glass>, tasks: Task[]) {
  const component = fixture.componentInstance as unknown as Internals;
  component.round.update((round) => ({
    ...round,
    tasks,
    again: tasks.map(() => false),
    work: component.startWork(tasks[0]),
  }));
  fixture.detectChanges();
}

function click(fixture: ComponentFixture<Glass>, selector: string, text?: string) {
  const buttons = [...el(fixture).querySelectorAll<HTMLButtonElement>(selector)];
  const button = text ? buttons.find((b) => b.textContent!.trim() === text) : buttons[0];
  if (!button) throw new Error(`No ${selector} ${text ?? ''}`);
  button.click();
  fixture.detectChanges();
}

function key(fixture: ComponentFixture<Glass>, value: string) {
  document.dispatchEvent(new KeyboardEvent('keydown', { key: value, bubbles: true }));
  fixture.detectChanges();
}

/** Walks the piece in hand to a cell: first into the top-left corner, then across and down. */
function walkTo(fixture: ComponentFixture<Glass>, x: number, y: number) {
  for (let n = 0; n < 4; n++) key(fixture, 'ArrowUp');
  for (let n = 0; n < 4; n++) key(fixture, 'ArrowLeft');
  for (let n = 0; n < x + 1; n++) key(fixture, 'ArrowRight');
  for (let n = 0; n < y + 1; n++) key(fixture, 'ArrowDown');
}

const status = (fixture: ComponentFixture<Glass>) =>
  el(fixture).querySelector('.status')!.textContent!.trim();
const hint = (fixture: ComponentFixture<Glass>) =>
  el(fixture).querySelector('.hint')?.textContent?.trim() ?? '';

const butterfly: Task = { kind: 'mirror', window: FIRST_WINDOWS[0] };

describe('the glass workshop', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    sessionStorage.clear();
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it('opens on the level card with the film, the tip and the kiln timer', () => {
    const fixture = setup('glass-1');
    const text = el(fixture).textContent!;
    expect(text).toContain(en.title);
    expect(text).toContain(en.tip1);
    expect(el(fixture).querySelectorAll('.ui-level')).toHaveLength(20);
    expect(el(fixture).querySelector('app-glass-demo')).not.toBeNull();
    expect(el(fixture).querySelectorAll('.ui-pace-card input')).toHaveLength(4);
  });

  it('starts a commission of five windows and a showpiece', () => {
    const fixture = setup('glass-1');
    start(fixture);
    expect(el(fixture).querySelectorAll('.slot')).toHaveLength(6);
    expect(el(fixture).querySelector('.order-line')!.textContent).toContain('Window 1 of 5');
    expect(el(fixture).querySelector('.mirror-board')).not.toBeNull();
  });

  it('hums and points at the rule after a wrong window, without glazing anything', () => {
    const fixture = setup('glass-1');
    start(fixture);
    useTasks(fixture, [butterfly, butterfly]);
    const before = el(fixture).querySelectorAll('button.cell:not(.clear)').length;
    click(fixture, '.fire-button');
    expect(hint(fixture)).toContain(en.hintMirror);
    expect(el(fixture).querySelector('.mirror-board.glow-line')).not.toBeNull();
    expect(el(fixture).querySelectorAll('button.cell:not(.clear)')).toHaveLength(before);
    expect(el(fixture).querySelector('.points strong')!.textContent).toBe('0');
  });

  it('fires a mirrored window and pays for a first try', () => {
    const fixture = setup('glass-1');
    start(fixture);
    useTasks(fixture, [butterfly, butterfly]);
    const guide = () => el(fixture).querySelector('.play-area')!.getAttribute('data-guide');
    // First the panes glow; the button only once there is glass to fire.
    expect(guide()).toBe('paint');
    const { w, cells } = FIRST_WINDOWS[0];
    for (const button of el(fixture).querySelectorAll<HTMLButtonElement>('button.cell')) {
      const index = Number(button.dataset['index']);
      const twin = Math.floor(index / w) * w + (w - 1 - (index % w));
      if (cells[twin]) button.click();
    }
    fixture.detectChanges();
    expect(guide()).toBe('fire');
    click(fixture, '.fire-button');
    expect(status(fixture)).toBe(en.firedFirst);
    expect(el(fixture).querySelector('.points strong')!.textContent).toBe('20');
    expect(el(fixture).querySelector('ui-reward-burst')).not.toBeNull();
    click(fixture, '.next-button');
    expect(el(fixture).querySelector('.order-line')!.textContent).toContain('The showpiece for');
  });

  it('moves between panes with the arrow keys and glazes with a tap', () => {
    const fixture = setup('glass-1');
    start(fixture);
    useTasks(fixture, [butterfly]);
    const first = el(fixture).querySelector<HTMLButtonElement>('button.cell[tabindex="0"]')!;
    expect(first.getAttribute('aria-label')).toContain('clear');
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    vi.runOnlyPendingTimers();
    fixture.detectChanges();
    const next = el(fixture).querySelector<HTMLButtonElement>('button.cell[tabindex="0"]')!;
    expect(Number(next.dataset['index'])).toBe(Number(first.dataset['index']) + 1);
    next.click();
    fixture.detectChanges();
    expect(next.getAttribute('aria-label')).toContain(en.colour1);
  });

  describe('glass pieces', () => {
    const house = FIRST_OUTLINES[0];
    const solution = outlineSolution(house);
    const fitted: Task = {
      kind: 'pieces',
      outline: house,
      poses: solution.map((p) => p.pose),
      name: false,
    };

    it('takes a piece with the keyboard, moves it with arrows and sets it in', () => {
      const fixture = setup('glass-5');
      start(fixture);
      useTasks(fixture, [fitted, fitted]);
      const roof = solution.findIndex((p) => p.kind === 'medium');
      const tray = el(fixture).querySelectorAll<HTMLButtonElement>('.tray-piece');
      expect(tray).toHaveLength(3);
      tray[roof].click();
      fixture.detectChanges();
      expect(tray[roof].getAttribute('aria-pressed')).toBe('true');
      walkTo(fixture, solution[roof].x, solution[roof].y);
      // Hovering right where it fits, it is still in hand: no set piece, no tick in the tray.
      const outline = el(fixture).querySelector('app-glass-outline')!;
      expect(outline.querySelector('.hand .hand-edge')).not.toBeNull();
      expect(outline.querySelector('.piece-lead')).toBeNull();
      expect(tray[roof].querySelector('.set-badge')).toBeNull();
      key(fixture, 'Enter');
      expect(status(fixture)).toBe('Clink! The triangle fits.');
      expect(tray[roof].classList).toContain('set');
      expect(tray[roof].querySelector('.set-badge')).not.toBeNull();
      expect(outline.querySelector('.hand')).toBeNull();
      expect(outline.querySelectorAll('.piece-lead')).toHaveLength(1);
      // It settles with a bounce, its cells flash in its colour and a tick pops up on it.
      expect(outline.querySelectorAll('.piece.is-settling')).toHaveLength(1);
      expect(outline.querySelector('.settle-flash')).not.toBeNull();
      expect(outline.querySelector('.settle-ring')).not.toBeNull();
      expect(outline.querySelector('.settle-tick')).not.toBeNull();
    });

    it('groups the arrows as a cross pad round "Set it in", with turn and flip in its corners', () => {
      const fixture = setup('glass-5');
      start(fixture);
      useTasks(fixture, [fitted, fitted]);
      const pad = el(fixture).querySelector('.piece-actions')!;
      expect(pad.getAttribute('role')).toBe('group');
      const labels = [...pad.querySelectorAll('button')].map(
        (b) => b.getAttribute('aria-label') ?? b.textContent!.trim(),
      );
      expect(labels).toEqual([
        en.turnButton,
        en.moveUp,
        en.flipButton,
        en.moveLeft,
        en.placeButton,
        en.moveRight,
        en.moveDown,
      ]);
      expect([...pad.querySelectorAll<HTMLButtonElement>('button')].every((b) => b.disabled)).toBe(
        true,
      );
      // Until then its place shows how to drag a piece in.
      expect(pad.classList).toContain('idle');
      expect(pad.querySelector('.drag-film')).not.toBeNull();
      click(fixture, '.tray-piece');
      expect([...pad.querySelectorAll<HTMLButtonElement>('button')].some((b) => b.disabled)).toBe(
        false,
      );
      expect(pad.classList).not.toContain('idle');
      expect(pad.querySelector('.drag-film')).toBeNull();
    });

    it('draws one window, and says what the hand does without moving it', () => {
      const fixture = setup('glass-5');
      start(fixture);
      useTasks(fixture, [fitted, fitted]);
      const { frame } = fixture.componentInstance as unknown as {
        frame: () => { framed: boolean };
      };
      expect(frame().framed).toBe(true);
      click(fixture, '.tray-piece');
      const note = el(fixture).querySelector('.status')!;
      expect(note.textContent!.trim()).not.toBe('');
      expect(note.classList).toContain('sr-only');
    });

    it('says try turning it when a piece only fits another way round, and never where', () => {
      const fixture = setup('glass-6');
      start(fixture);
      const roofOnly = { name: 'house', rows: ['JL'], kinds: ['medium'] } as const;
      const upsideDown = turnPose(turnPose({ turn: 0, flip: false }));
      useTasks(fixture, [
        { kind: 'pieces', outline: roofOnly, poses: [upsideDown], name: false },
        { kind: 'pieces', outline: roofOnly, poses: [upsideDown], name: false },
      ]);
      click(fixture, '.tray-piece');
      walkTo(fixture, 0, 0);
      click(fixture, '.place-button');
      expect(hint(fixture)).toContain(en.hintTurn);
      expect(el(fixture).querySelector('.play-area')!.getAttribute('data-guide')).toBe('turn');
      expect(el(fixture).querySelector('.tray-piece.set')).toBeNull();
      // Two turns and it fits where it was.
      key(fixture, 'r');
      key(fixture, 'r');
      key(fixture, 'Enter');
      expect(status(fixture)).toBe(en.firedFirst);
    });

    it('asks for the shape’s name once the window is full on the flipping level', () => {
      const fixture = setup('glass-7');
      start(fixture);
      useTasks(fixture, [{ ...fitted, name: true }, fitted]);
      for (let i = 0; i < solution.length; i++) {
        const piece = solution[i];
        el(fixture).querySelectorAll<HTMLButtonElement>('.tray-piece')[i].click();
        fixture.detectChanges();
        walkTo(fixture, piece.x, piece.y);
        key(fixture, 'Enter');
      }
      expect(el(fixture).querySelector('.ask')!.textContent).toContain(en.askShape);
      click(fixture, '.shape-choice', 'Rectangle');
      expect(hint(fixture)).toContain(en.hintName);
      const glowing = el(fixture).querySelectorAll('.tray-piece');
      expect(glowing).toHaveLength(0);
    });
  });

  describe('crystal towers', () => {
    const tower = parseTower(['21', '11']);

    it('fills the golden box once the child knows how many cubes are missing', () => {
      const fixture = setup('glass-20');
      start(fixture);
      const tower = parseTower(['22', '11']);
      const task: Task = { kind: 'count', tower, fill: true, choices: [1, 2, 3, 6] };
      useTasks(fixture, [task, task]);
      const gold = () => el(fixture).querySelectorAll('app-tower-sketch path.top.own').length;
      expect(el(fixture).querySelectorAll('app-tower-sketch .cage')).toHaveLength(2);
      expect(gold()).toBe(0);
      click(fixture, '.number-choice', '6');
      expect(hint(fixture)).toContain(en.hintFill);
      click(fixture, '.number-choice', '2');
      expect(gold()).toBe(2);
    });

    it('counts cubes, turns the tower and hints without the answer', () => {
      const fixture = setup('glass-9');
      start(fixture);
      useTasks(fixture, [
        { kind: 'count', tower, choices: [4, 5, 6, 7] },
        { kind: 'count', tower, choices: [4, 5, 6, 7] },
      ]);
      expect(el(fixture).querySelector('app-tower-sketch')).not.toBeNull();
      click(fixture, '.number-choice', '4');
      expect(hint(fixture)).toContain(en.hintCount);
      expect(hint(fixture)).not.toContain(String(cubeCount(tower)));
      expect(el(fixture).querySelector('.play-area')!.getAttribute('data-guide')).toBe('view');
      click(fixture, '.view-button');
      expect(status(fixture)).toBe(en.noteTurnedTower);
      // After a wrong number the choices no longer hop: the halo would close in on the answer.
      expect(el(fixture).querySelector('.play-area')!.getAttribute('data-guide')).toBeNull();
      click(fixture, '.number-choice', '5');
      expect(status(fixture)).toBe(en.built);
      expect(el(fixture).querySelector('.order-line')!.textContent).toContain('Tower 1 of 1');
    });

    it('builds a tower from its plan with the plus and minus buttons', () => {
      const fixture = setup('glass-10');
      start(fixture);
      useTasks(fixture, [
        { kind: 'build', tower, from: 'plan' },
        { kind: 'build', tower, from: 'plan' },
      ]);
      const add = () => el(fixture).querySelectorAll<HTMLButtonElement>('.pad-add');
      expect(add()).toHaveLength(4);
      expect(add()[0].getAttribute('aria-label')).toBe(
        `Back left, plan ${tower.heights[0]}: 0 cubes. Add a cube`,
      );
      expect(add()[0].textContent).toContain(String(tower.heights[0]));
      add()[0].click();
      fixture.detectChanges();
      expect(status(fixture)).toBe('Back left: 1 cube.');
      el(fixture).querySelectorAll<HTMLButtonElement>('.pad-remove')[0].click();
      fixture.detectChanges();
      click(fixture, '.fire-button');
      expect(hint(fixture)).toContain(en.hintBuild);
      tower.heights.forEach((h, i) => {
        for (let n = 0; n < h + 1; n++) add()[i].click();
        fixture.detectChanges();
        el(fixture).querySelectorAll<HTMLButtonElement>('.pad-remove')[i].click();
      });
      fixture.detectChanges();
      click(fixture, '.fire-button');
      expect(status(fixture)).toBe(en.built);
    });
  });

  it('builds from a front and a side view, takes any tower that matches both and names the view that does not', () => {
    const fixture = setup('glass-13');
    start(fixture);
    // Front: stacks 2 and 1. From the right: the front row 1 high, the back row 2.
    const goal = parseTower(['21', '10']);
    useTasks(fixture, [
      { kind: 'build', tower: goal, from: 'views' },
      { kind: 'build', tower: goal, from: 'views' },
    ]);
    expect(el(fixture).querySelectorAll('.view-card')).toHaveLength(2);
    expect(el(fixture).querySelector('.pad-plan')).toBeNull();
    const add = (i: number, n = 1) => {
      for (let k = 0; k < n; k++)
        el(fixture).querySelectorAll<HTMLButtonElement>('.pad-add')[i].click();
      fixture.detectChanges();
    };
    // The back row only: right from the front, not yet from the side.
    add(0, 2);
    add(1);
    click(fixture, '.fire-button');
    expect(hint(fixture)).toContain(en.hintViewsSide);
    expect(hint(fixture)).not.toMatch(/\d/);
    // Not right yet, so nothing says where this tower differs.
    expect(fixture.componentInstance['frame']().own).toEqual([]);
    // A cube at the front right, not the front left as in the goal, matches both pictures too.
    add(3);
    expect(fixture.componentInstance['frame']().own).toEqual([]);
    click(fixture, '.fire-button');
    expect(status(fixture)).toBe(en.builtOwn);
    expect(el(fixture).querySelector('ui-reward-burst')!.textContent).toContain(en.ownBonus);
    expect(fixture.componentInstance['frame']().own).toEqual([2, 3]);
    // The flat scene shows them too: two gold squares and the cube on one of them.
    expect(el(fixture).querySelectorAll('.square.own')).toHaveLength(2);
    expect(el(fixture).querySelectorAll('path.top.own')).toHaveLength(1);
    // The tower that needed a second go comes back once before the showpiece.
    expect(el(fixture).querySelectorAll('.slot')).toHaveLength(3);
    click(fixture, '.next-button');
    expect(el(fixture).querySelector('.banner')!.textContent).toContain(en.encoreBanner);
    expect(el(fixture).querySelectorAll('.view-card')).toHaveLength(2);
    add(0, 2);
    add(1);
    add(2);
    click(fixture, '.fire-button');
    expect(status(fixture)).toBe(en.builtFirst);
    expect(fixture.componentInstance['frame']().own).toEqual([]);
    // It does not come back a second time, and the encore does not count towards the stars.
    expect(el(fixture).querySelectorAll('.slot')).toHaveLength(3);
    expect(fixture.componentInstance['round']().firstTries).toBe(0);
  });

  it('finishes the commission with stars, a note and a showpiece for the gallery', () => {
    const rounds = recordedRounds();
    const fixture = setup('glass-9');
    const win = vi.spyOn(music(fixture), 'win');
    start(fixture);
    const tower = parseTower(['1']);
    const task: Task = { kind: 'count', tower, choices: [1, 2, 3, 4] };
    useTasks(fixture, [task, task]);
    click(fixture, '.number-choice', '1');
    click(fixture, '.next-button');
    click(fixture, '.number-choice', '1');
    click(fixture, '.next-button');
    expect(el(fixture).querySelector('.outcome')).not.toBeNull();
    expect(el(fixture).textContent).toContain(en.perfectRound);
    expect(el(fixture).querySelector('.stars')!.getAttribute('aria-label')).toBe('3 of 3 stars');
    expect(win).toHaveBeenCalledWith(3);
    expect(TestBed.inject(ProgressService).progress().mastered).toContain('glass-9');
    expect(rounds()).toEqual([{ levelId: 'glass-9', stars: 3, correct: 2, mistakes: 0 }]);
    expect(
      TestBed.inject(GlassScores)
        .gallery()
        .map((item) => item.level),
    ).toEqual(['glass-9']);
  });

  it('holds the kiln while the how-to film is open, and loses only the bonus when it cools', () => {
    localStorage.setItem('feenland.glass-pace.v1', 'fast');
    const fixture = setup('glass-9');
    const { pause, resume, hurry } = {
      pause: vi.spyOn(music(fixture), 'pause'),
      resume: vi.spyOn(music(fixture), 'resume'),
      hurry: vi.spyOn(music(fixture), 'hurry'),
    };
    start(fixture);
    const tower = parseTower(['1']);
    useTasks(fixture, [
      { kind: 'count', tower, choices: [1, 2, 3, 4] },
      { kind: 'count', tower, choices: [1, 2, 3, 4] },
    ]);
    click(fixture, '.help');
    expect(el(fixture).querySelector('ui-coach-dialog')).not.toBeNull();
    expect(pause).toHaveBeenCalled();
    click(fixture, 'ui-coach-dialog .button');
    expect(el(fixture).querySelector('ui-coach-dialog')).toBeNull();
    expect(resume).toHaveBeenCalled();
    const track = () => el(fixture).querySelector('.stage ui-time-track');
    expect(track()!.getAttribute('data-state')).toBe('running');
    step(fixture, 60_000);
    fixture.detectChanges();
    expect(status(fixture)).toBe(en.cooled);
    // The tune hurried for the kiln's last seconds and calmed once it cooled.
    expect(hurry).toHaveBeenCalledWith(true);
    expect(hurry).toHaveBeenLastCalledWith(false);
    // The fire is out and the frost has come in, until a window is fired: then the fire roars.
    expect(track()!.getAttribute('data-state')).toBe('over');
    expect(el(fixture).querySelector('app-glass-chill')!.classList).toContain('is-out');
    click(fixture, '.number-choice', '1');
    expect(el(fixture).querySelector('.points strong')!.textContent).toBe('20');
    expect(track()).toBeNull();
    expect(el(fixture).querySelector('app-glass-chill')!.classList).not.toContain('is-out');
  });

  it('lets the heat bonus fly off the track for a window fired in time', () => {
    localStorage.setItem('feenland.glass-pace.v1', 'fast');
    const fixture = setup('glass-9');
    start(fixture);
    useTasks(fixture, [{ kind: 'count', tower: parseTower(['1']), choices: [1, 2, 3, 4] }]);
    click(fixture, '.number-choice', '1');
    const track = el(fixture).querySelector('ui-time-track')!;
    expect(track.getAttribute('data-state')).toBe('won');
    expect(track.textContent).toContain('+15');
  });

  it('has no track and no frost without a timer', () => {
    localStorage.setItem('feenland.glass-pace.v1', 'off');
    const fixture = setup('glass-9');
    start(fixture);
    expect(el(fixture).querySelector('ui-time-track, app-glass-chill')).toBeNull();
  });

  it('switches music and effects together from the header', () => {
    const fixture = setup('glass-1');
    el(fixture).querySelector<HTMLButtonElement>('ui-sound-toggle button')!.click();
    fixture.detectChanges();
    expect(TestBed.inject(PlaytestStore).audio()).toMatchObject({ music: false, effects: false });
  });
});
