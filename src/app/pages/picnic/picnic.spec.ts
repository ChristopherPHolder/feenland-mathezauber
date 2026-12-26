import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { HatcheryStore } from '../../core/dragons/hatchery-store';
import { GameMusic } from '../../shared/game-music';
import { frac } from './fractions';
import { bigger, Task } from './picnic-levels';
import { fractionWords, picnicTranslations } from './picnic-messages';
import { PicnicSounds } from './picnic-sounds';
import { segments } from './picnic';
import { startTask, TaskState } from './picnic-task';
import { recordedRounds } from '../../testing/recorded-rounds';
import { PICNIC_MUSIC } from './picnic-music';

/** Moves time on in quarter seconds, letting the page and its effects catch up at each step. */
function step(fixture: ComponentFixture<unknown>, ms: number) {
  for (let t = 0; t < ms; t += 250) {
    vi.advanceTimersByTime(Math.min(250, ms - t));
    fixture.detectChanges();
  }
}

const en = picnicTranslations.en;

interface Internals {
  round: WritableSignal<{
    tasks: readonly Task[];
    state: TaskState;
    index: number;
    echoes: readonly number[];
  }>;
  next(): void;
}

async function setup(id: string) {
  const { Picnic } = await import('./picnic');
  TestBed.configureTestingModule({
    imports: [Picnic],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(Picnic);
  fixture.detectChanges();
  return fixture;
}

type Fixture = ComponentFixture<unknown>;
const el = (fixture: Fixture) => fixture.nativeElement as HTMLElement;

function start(fixture: Fixture) {
  el(fixture).querySelector<HTMLButtonElement>('.start-dock button')!.click();
  fixture.detectChanges();
}

/** Puts a known share first in the round. */
function useTask(fixture: Fixture, task: Task) {
  const component = fixture.componentInstance as unknown as Internals;
  component.round.update((round) => ({
    ...round,
    tasks: [task, ...round.tasks.slice(1)],
    state: startTask(task),
  }));
  fixture.detectChanges();
}

function click(fixture: Fixture, selector: string, index = 0) {
  const button = el(fixture).querySelectorAll<HTMLButtonElement>(selector)[index];
  if (!button) throw new Error(`No ${selector} #${index}`);
  button.click();
  fixture.detectChanges();
}

/** The status line as a screen reader hears it: fractions as words, not digits. */
function status(fixture: Fixture) {
  const line = el(fixture).querySelector('.status')!.cloneNode(true) as HTMLElement;
  line.querySelectorAll('[aria-hidden="true"]').forEach((node) => node.remove());
  return line.textContent!.replace(/\s+/g, ' ').trim();
}

describe('Picnic', () => {
  afterEach(() => {
    localStorage.clear();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('opens on a level card with the film, the ant choice and twenty levels', async () => {
    const fixture = await setup('picnic-1');
    const host = el(fixture);
    expect(host.querySelectorAll('.ui-level')).toHaveLength(20);
    expect(host.querySelector('.ui-level[aria-current="page"]')!.textContent!.trim()).toBe('1');
    expect(host.querySelector('app-picnic-demo')).not.toBeNull();
    expect(host.querySelectorAll('.ui-pace-card input')).toHaveLength(4);
    expect(host.querySelectorAll('.friend-row li')).toHaveLength(20);
  });

  it('cuts a pie fairly in halves and munches', async () => {
    const fixture = await setup('picnic-1');
    start(fixture);
    useTask(fixture, { kind: 'cut', food: 'pie', parts: 2, preset: [] });
    const warm = vi.spyOn(TestBed.inject(HatcheryStore), 'warm');
    const marks = el(fixture).querySelectorAll<HTMLButtonElement>('.mark');
    expect(marks).toHaveLength(11);
    expect(el(fixture).querySelector<HTMLButtonElement>('.share-button')!.disabled).toBe(true);
    // An uneven cut first: the help shows the pieces side by side, never where to cut.
    click(fixture, '.mark', 4);
    expect(marks[4].getAttribute('aria-pressed')).toBe('true');
    click(fixture, '.share-button');
    expect(el(fixture).querySelector('.hint')!.textContent).toContain('same size');
    expect(el(fixture).querySelectorAll('.side-by-side path')).toHaveLength(2);
    // The smallest and the biggest piece are marked on the pie itself, until the next cut.
    expect(el(fixture).querySelectorAll('.cutter .piece.smallest')).toHaveLength(1);
    expect(el(fixture).querySelectorAll('.cutter .piece.biggest')).toHaveLength(1);
    // Take that cut away and cut opposite the top.
    click(fixture, '.mark', 4);
    expect(el(fixture).querySelector('.cutter .piece.smallest')).toBeNull();
    click(fixture, '.mark', 5);
    click(fixture, '.share-button');
    expect(status(fixture)).toContain('one half');
    expect(warm).not.toHaveBeenCalled();
    expect(el(fixture).querySelector('ui-reward-burst')).not.toBeNull();
  });

  it('names a share with stacked fractions that screen readers hear as words', async () => {
    const fixture = await setup('picnic-5');
    start(fixture);
    useTask(fixture, {
      kind: 'name',
      food: 'pie',
      share: frac(3, 4),
      choices: [frac(1, 4), frac(3, 4), frac(3, 5), frac(2, 4)],
    });
    const choices = [...el(fixture).querySelectorAll<HTMLButtonElement>('.fraction-choice')];
    expect(choices.map((b) => b.querySelector('.words')!.textContent)).toEqual([
      'one quarter',
      'three quarters',
      'three fifths',
      'two quarters',
    ]);
    expect(choices[1].querySelector('.n')!.textContent).toBe('3');
    expect(choices[1].querySelector('.d')!.textContent).toBe('4');
    // Three fifths miscounts the pieces: the help is about the bottom number.
    click(fixture, '.fraction-choice', 2);
    expect(el(fixture).querySelector('.hint')!.textContent).toContain('bottom number');
    expect(choices[2].disabled).toBe(true);
    click(fixture, '.fraction-choice', 1);
    expect(status(fixture)).toContain('three quarters');
  });

  it('asks the child to finish "more friends, so each slice is …" after a slip', async () => {
    const fixture = await setup('picnic-7');
    start(fixture);
    useTask(fixture, {
      kind: 'compare',
      food: 'pie',
      left: frac(1, 3),
      right: frac(1, 6),
      covered: false,
      same: false,
    });
    expect(el(fixture).querySelector('.work')!.getAttribute('data-guide')).toBe('choices');
    // The blankets themselves are the answers, so the card does not draw them again.
    expect(el(fixture).querySelector('.pair')!.getAttribute('data-guide')).toBe('pair');
    expect(el(fixture).querySelector('.work app-picnic-food')).toBeNull();
    click(fixture, '.blanket-choice', 1);
    expect(el(fixture).querySelector('.hint')!.textContent).toContain(en.helpMoreFriends);
    // Only the answer is left, so the "tap here" halo must not ring it.
    expect(el(fixture).querySelector('[data-guide]')).toBeNull();
    const thought = el(fixture).querySelectorAll<HTMLButtonElement>('.finish-thought button');
    thought[1].click();
    fixture.detectChanges();
    expect(el(fixture).querySelector('.thought')!.textContent).toContain(en.moreRight);
    click(fixture, '.blanket-choice', 0);
    expect(status(fixture)).toContain('one third is more than one sixth');
    // A right answer says why, too.
    expect(status(fixture)).toContain('Fewer friends, bigger slices');
  });

  it('brings a share like a missed one back two shares later as a second helping', async () => {
    const fixture = await setup('picnic-7');
    start(fixture);
    useTask(fixture, {
      kind: 'compare',
      food: 'pie',
      left: frac(1, 3),
      right: frac(1, 6),
      covered: false,
      same: false,
    });
    const component = fixture.componentInstance as unknown as Internals;
    click(fixture, '.blanket-choice', 1);
    expect(component.round().echoes).toEqual([2]);
    const again = component.round().tasks[2];
    expect(again.kind).toBe('compare');
    click(fixture, '.blanket-choice', 0);
    expect(el(fixture).querySelector('.second-helping')).toBeNull();
    component.next();
    fixture.detectChanges();
    const second = component.round().state.task;
    if (second.kind !== 'compare') throw new Error('Level 7 compares');
    click(fixture, '.blanket-choice', bigger(second) === 'left' ? 0 : 1);
    component.next();
    fixture.detectChanges();
    expect(component.round().index).toBe(2);
    expect(el(fixture).querySelector('.second-helping')!.textContent).toContain(en.secondHelping);
  });

  it('halves the quarters on a pie with sixteen marks', async () => {
    const fixture = await setup('picnic-13');
    start(fixture);
    useTask(fixture, { kind: 'cut', food: 'pie', parts: 8, preset: [0, 4, 8, 12], ticks: 16 });
    // The given quarters are no reason to share yet.
    expect(status(fixture)).toContain('Tap the marks');
    const marks = [...el(fixture).querySelectorAll<HTMLButtonElement>('.mark')];
    expect(marks).toHaveLength(12);
    expect(marks.at(-1)!.getAttribute('aria-label')).toContain('15');
    for (const mark of [2, 6, 10, 14])
      marks.find((button) => button.getAttribute('aria-label')!.endsWith(` ${mark}`))!.click();
    fixture.detectChanges();
    click(fixture, '.share-button');
    expect(status(fixture)).toContain('one eighth');
  });

  it('asks what is left, and never names it in the help', async () => {
    const fixture = await setup('picnic-15');
    start(fixture);
    useTask(fixture, {
      kind: 'parts',
      op: 'rest',
      food: 'pie',
      first: frac(3, 8),
      second: null,
      share: frac(5, 8),
      choices: [frac(3, 8), frac(5, 8), frac(6, 8), frac(5, 9)],
      covered: false,
    });
    expect(el(fixture).querySelectorAll('.on-food .piece.gone')).toHaveLength(3);
    click(fixture, '.fraction-choice', 0);
    const hint = el(fixture).querySelector('.hint')!.textContent!;
    expect(hint).toContain('still there');
    expect(hint).not.toMatch(/five|5/);
    click(fixture, '.fraction-choice', 1);
    expect(status(fixture)).toContain('five eighths is left');
  });

  it('puts two friends’ pieces together, first seen and then under a cloth', async () => {
    const fixture = await setup('picnic-16');
    start(fixture);
    const task = {
      kind: 'parts',
      op: 'join',
      food: 'bar',
      first: frac(2, 5),
      second: frac(1, 5),
      share: frac(3, 5),
      choices: [frac(3, 10), frac(3, 5), frac(4, 5), frac(2, 5)],
      covered: false,
    } as const;
    useTask(fixture, task);
    expect(el(fixture).querySelectorAll('.on-food .piece.jam')).toHaveLength(2);
    expect(el(fixture).querySelectorAll('.on-food .piece.cream')).toHaveLength(1);
    useTask(fixture, { ...task, covered: true });
    expect(el(fixture).querySelector('.on-food .piece')).toBeNull();
    click(fixture, '.fraction-choice', 0);
    expect(el(fixture).querySelector('.hint')!.textContent).toContain('stay the same size');
    click(fixture, '.fraction-choice', 1);
    expect(status(fixture)).toContain('three fifths');
    // The cloth comes off once it is right, and the camera goes back to everybody.
    expect(el(fixture).querySelector('.on-food')).toBeNull();
    expect(el(fixture).querySelectorAll('app-picnic-scene .food .piece')).toHaveLength(5);
  });

  it('works out a fraction of an hour, which has 60 minutes', async () => {
    const fixture = await setup('picnic-17');
    start(fixture);
    useTask(fixture, {
      kind: 'measure',
      unit: 'hour',
      share: frac(3, 4),
      choices: [15, 30, 45, 50],
    });
    expect(el(fixture).querySelector('.board .on-vessel')!.getAttribute('aria-label')).toContain(
      '4 equal parts',
    );
    click(fixture, '.number-choice', 1);
    expect(el(fixture).querySelector('.hint')!.textContent).toContain('not 100');
    click(fixture, '.number-choice', 0);
    expect(el(fixture).querySelector('.hint')!.textContent).toContain('That is one part');
    click(fixture, '.number-choice', 2);
    expect(status(fixture)).toContain('three quarters of an hour is 45 minutes');
  });

  it('deals berries in handfuls, then asks for the share of the group', async () => {
    const fixture = await setup('picnic-11');
    start(fixture);
    useTask(fixture, {
      kind: 'deal',
      share: frac(3, 4),
      total: 12,
      handfuls: [1, 2],
      choices: [3, 8, 9, 10],
    });
    expect(el(fixture).querySelectorAll('.plate')).toHaveLength(4);
    expect(el(fixture).querySelectorAll('.plate.later')).toHaveLength(1);
    // They stand on the scene, not a second time on the card.
    expect(el(fixture).querySelectorAll('.board app-picnic-deal')).toHaveLength(1);
    expect(el(fixture).querySelector('.work app-picnic-deal')).toBeNull();
    click(fixture, '.handful', 1);
    expect(el(fixture).querySelector<HTMLButtonElement>('.handful:nth-child(2)')!.disabled).toBe(
      true,
    );
    click(fixture, '.handful', 0);
    expect(el(fixture).querySelectorAll('.number-choice')).toHaveLength(4);
    click(fixture, '.number-choice', 0);
    expect(el(fixture).querySelector('.hint')!.textContent).toContain('for later');
    click(fixture, '.number-choice', 2);
    expect(status(fixture)).toContain('three quarters of 12 is 9');
  });

  it('takes a friend’s pieces away from what is there', async () => {
    const fixture = await setup('picnic-19');
    start(fixture);
    useTask(fixture, {
      kind: 'parts',
      op: 'take',
      food: 'pie',
      first: frac(7, 8),
      second: frac(2, 8),
      share: frac(5, 8),
      choices: [frac(2, 8), frac(5, 8), frac(6, 8), frac(5, 7)],
      covered: false,
    });
    const pieces = (kind: string) => el(fixture).querySelectorAll(`.on-food .piece.${kind}`);
    expect(pieces('gone')).toHaveLength(1);
    click(fixture, '.fraction-choice', 0);
    expect(el(fixture).querySelector('.hint')!.textContent).toContain('take away');
    click(fixture, '.fraction-choice', 1);
    expect(status(fixture)).toContain('five eighths is left');
  });

  it('asks for the whole basket and fills the empty plates at the end', async () => {
    const fixture = await setup('picnic-20');
    start(fixture);
    useTask(fixture, {
      kind: 'deal',
      share: frac(1, 3),
      total: 12,
      handfuls: [],
      choices: [7, 8, 12, 16],
      whole: true,
    });
    const berries = () =>
      [...el(fixture).querySelectorAll('.board .plate')].map(
        (plate) => plate.querySelectorAll('.berry').length,
      );
    expect(berries()).toEqual([4, 0, 0]);
    expect(el(fixture).querySelector('#ask')!.textContent).toContain('of the berries is 4');
    click(fixture, '.number-choice', 0);
    expect(el(fixture).querySelector('.hint')!.textContent).toContain('Every plate');
    click(fixture, '.number-choice', 2);
    expect(berries()).toEqual([4, 4, 4]);
    expect(status(fixture)).toContain('one third of 12 is 4');
  });

  it('has no time track without ants', async () => {
    const fixture = await setup('picnic-4');
    start(fixture);
    expect(el(fixture).querySelector('ui-time-track')).toBeNull();
  });

  it('lets the ants take only the crumb when they arrive', async () => {
    vi.useFakeTimers();
    localStorage.setItem('feenland.picnic-pace.v1', 'fast');
    const hurry = vi.spyOn(GameMusic.prototype, 'hurry');
    const fixture = await setup('picnic-4');
    const sounds = vi.spyOn(fixture.debugElement.injector.get(PicnicSounds), 'play');
    start(fixture);
    expect(el(fixture).querySelector('ui-time-track')).not.toBeNull();
    step(fixture, 60_000);
    fixture.detectChanges();
    expect(status(fixture)).toContain('crumb');
    expect(el(fixture).querySelector('ui-time-track[data-state="over"]')).not.toBeNull();
    // The band hurries while the ants close in, they tick nearer, march in, and it calms down.
    expect(hurry).toHaveBeenCalledWith(true);
    expect(hurry).toHaveBeenLastCalledWith(false);
    expect(sounds).toHaveBeenCalledWith('tick', 1);
    expect(sounds).toHaveBeenCalledWith('ants');
  });

  it('turns the music up for a golden streak and ends with the fanfare for the stars', async () => {
    const rounds = recordedRounds();
    vi.useFakeTimers();
    const play = vi.spyOn(GameMusic.prototype, 'play');
    const intensity = vi.spyOn(GameMusic.prototype, 'intensity');
    const win = vi.spyOn(GameMusic.prototype, 'win');
    const fixture = await setup('picnic-1');
    expect(play).toHaveBeenLastCalledWith(PICNIC_MUSIC, 0);
    const sounds = vi.spyOn(fixture.debugElement.injector.get(PicnicSounds), 'play');
    start(fixture);
    expect(play).toHaveBeenLastCalledWith(PICNIC_MUSIC, 1);
    const pie: Task = { kind: 'cut', food: 'pie', parts: 2, preset: [] };
    (fixture.componentInstance as unknown as Internals).round.update((round) => ({
      ...round,
      tasks: round.tasks.map(() => pie),
      state: startTask(pie),
    }));
    fixture.detectChanges();
    for (let share = 0; share < 7; share++) {
      click(fixture, '.mark', 5);
      click(fixture, '.share-button');
      vi.advanceTimersByTime(4000);
      fixture.detectChanges();
    }
    expect(intensity).toHaveBeenCalledWith(2);
    expect(sounds).toHaveBeenCalledWith('trumpet', 0, expect.any(Number));
    expect(sounds).toHaveBeenCalledWith('cake');
    expect(win).toHaveBeenCalledOnce();
    expect(win).toHaveBeenCalledWith(3);
    expect(rounds()).toEqual([{ levelId: 'picnic-1', stars: 3, correct: 7, mistakes: 0 }]);
  });

  it('opens the film from ? and holds the ants while it is open', async () => {
    const pause = vi.spyOn(GameMusic.prototype, 'pause');
    const resume = vi.spyOn(GameMusic.prototype, 'resume');
    const fixture = await setup('picnic-2');
    start(fixture);
    click(fixture, '.help');
    expect(el(fixture).querySelector('ui-coach-dialog app-picnic-demo')).not.toBeNull();
    expect(pause).toHaveBeenCalledOnce();
    click(fixture, 'ui-coach-dialog .button.primary');
    expect(el(fixture).querySelector('ui-coach-dialog')).toBeNull();
    expect(resume).toHaveBeenCalledOnce();
  });
});

describe('segments', () => {
  it('puts stacked fractions where the message has {f} and {g}', () => {
    const words = (f: { n: number; d: number }) => fractionWords('de', f);
    expect(
      segments('Ja! {f} ist mehr als {g}.', {}, { f: frac(1, 3), g: frac(1, 6) }, words),
    ).toEqual([
      { text: 'Ja! ' },
      { fraction: frac(1, 3), words: 'ein Drittel', after: '' },
      { text: ' ist mehr als ' },
      // The full stop stays with its fraction, so it never starts a line.
      { fraction: frac(1, 6), words: 'ein Sechstel', after: '.' },
    ]);
  });

  it('says fractions aloud in every language', () => {
    expect(fractionWords('en', frac(3, 4))).toBe('three quarters');
    expect(fractionWords('de', frac(2, 3))).toBe('zwei Drittel');
    expect(fractionWords('es', frac(1, 2))).toBe('un medio');
    expect(fractionWords('fr', frac(3, 4))).toBe('trois quarts');
    expect(fractionWords('fr', frac(1, 3))).toBe('un tiers');
  });
});
