import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { TimeMuseum } from './museum';
import { clueOf, tellsOf } from './museum-facts';
import type { MuseumFrame } from './museum-frame';
import { answersOf, choices, current, type MuseumPlay } from './museum-game';
import type { MuseumLayout, Place } from './museum-layout';
import { museumTranslations } from './museum-messages';
import { museumStages, type MuseumTask } from './museum-stages';
import { older } from './museum-things';

const en = museumTranslations.en;

interface Round {
  readonly halls: readonly MuseumTask[];
  readonly play: MuseumPlay;
  readonly phase: 'play' | 'done' | 'turn' | 'party';
  readonly clean: readonly boolean[];
  readonly early: number;
  readonly late: boolean;
  readonly score: number;
  readonly complete: boolean;
}
interface Internals {
  round: WritableSignal<Round>;
  frame(): MuseumFrame;
  layout(): MuseumLayout;
  carry(): unknown;
  over(): unknown;
  beads(): readonly unknown[];
  nextTap(): boolean;
  shows(): unknown;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.museum-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [TimeMuseum],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(TimeMuseum);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const game = fixture.componentInstance as unknown as Internals;
  const all = (selector: string) => [...root.querySelectorAll<HTMLButtonElement>(selector)];
  const text = (selector: string) => root.querySelector(selector)?.textContent?.trim() ?? '';
  const wait = async (ms: number) => {
    for (let t = 0; t < ms; t += 250) {
      vi.advanceTimersByTime(250);
      fixture.detectChanges();
      // Angular takes that many changes for an endless loop unless the browser gets a turn.
      await Promise.resolve();
    }
  };
  const click = (selector: string) => {
    const [button] = all(selector);
    if (!button) throw new Error(`No ${selector}`);
    button.click();
    fixture.detectChanges();
  };
  const key = (name: string) => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));
    fixture.detectChanges();
  };
  const play = () => game.round().play;
  const phase = () => game.round().phase;
  /** A finger on the picture. */
  const point = (type: string, clientX: number, clientY: number) => {
    const event = new MouseEvent(type, { clientX, clientY, bubbles: true, button: 0 });
    Object.assign(event, { pointerId: 1, pointerType: 'touch' });
    root.querySelector('.glass')!.dispatchEvent(event);
    fixture.detectChanges();
  };
  /** From the middle of one place to another one. */
  const drags = (from: Place, x: number, y: number) => {
    point('pointerdown', from.x, from.y - from.size * 0.4);
    point('pointermove', from.x + 20, from.y - from.size * 0.4);
    point('pointermove', x, y);
  };
  const until = async (...phases: Round['phase'][]) => {
    for (let n = 0; n < 80 && !phases.includes(phase()); n++) await wait(250);
    expect(phases).toContain(phase());
  };
  const spot = (n: number) => click(`.spot[data-spot="${n}"]`);
  const wrong = () =>
    Array.from({ length: choices(play()) }, (_, n) => n).find(
      (n) => !answersOf(play()).includes(n) && !play().struck.includes(n),
    )!;
  /** One answer, right away. */
  const solve = async () => {
    if (play().task.kind === 'sort') {
      const { length } = play().row;
      for (let n = 0; n < length; n++) {
        let first = n;
        for (let k = n; k < length; k++) if (older(play().row[k]!, play().row[first]!)) first = k;
        if (first === n) continue;
        spot(n);
        spot(first);
      }
      click('.doors');
    } else spot(answersOf(play())[0]!);
    expect(phase()).toBe('done');
    await until('play', 'party');
  };
  return { game, all, text, wait, click, key, point, drags, play, phase, solve, spot, wrong, until, root, begin: () => click('.start-dock .button') }; // prettier-ignore
}

describe('The Time Museum', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(museumStages.map(({ stage }) => stage))(
    'level %i: whoever is right at once gets every star, and a bone',
    async (stage) => {
      const rounds = recordedRounds();
      const museum = setup(`museum-${stage}`);
      expect(museum.all('.album button')).toHaveLength(0);
      museum.begin();
      for (let n = 0; n < 12 && museum.phase() !== 'party'; n++) await museum.solve();
      const { clean, score } = museum.game.round();
      expect(clean).toEqual(museum.game.beads().map(() => true));
      await museum.wait(6000);
      expect(museum.game.round().complete).toBe(true);
      expect(JSON.parse(localStorage.getItem('feenland.museum.v1')!).best).toEqual({
        [`museum-${stage}`]: score,
      });
      expect(museum.all('.won-picture')).toHaveLength(1);
      expect(museum.text('.won-tells')).toBe(en[`tells${stage}` as 'tells1']);
      expect(rounds()).toEqual([
        { levelId: `museum-${stage}`, stars: 3, correct: clean.length, mistakes: 0 },
      ]);
    },
  );

  it('carries a thing from the trolley into a gap', async () => {
    const museum = setup('museum-1');
    museum.begin();
    expect(museum.game.shows()).toBeTruthy();
    const thing = current(museum.play())!;
    const { guest, gaps } = museum.game.layout();
    const { x, y } = gaps[answersOf(museum.play())[0]!]!;
    museum.drags(guest, x, y);
    expect(museum.game.carry()).toMatchObject({ x, y });
    expect(museum.game.over()).toMatchObject({ on: 'gap' });
    expect(museum.game.shows()).toBeNull();
    museum.point('pointerup', x, y);
    expect(museum.game.carry()).toBeNull();
    expect(museum.phase()).toBe('done');
    expect(museum.play().row).toContain(thing);
    expect(museum.text('.status')).toContain(tellsOf('en', thing));
    // A tap goes on, but not by accident right after the answer.
    museum.point('pointerdown', 10, 10);
    expect(museum.phase()).toBe('done');
    await museum.wait(1000);
    museum.point('pointerdown', 10, 10);
    expect(museum.phase()).toBe('play');
  });

  it('lets go of a thing over nothing, and nothing happens', () => {
    const museum = setup('museum-1');
    museum.begin();
    const { guest } = museum.game.layout();
    museum.drags(guest, guest.x, guest.y);
    museum.point('pointerup', guest.x, guest.y);
    expect(museum.phase()).toBe('play');
    expect(museum.play().misses).toBe(0);
  });

  it('says something about whatever is tapped', () => {
    const museum = setup('museum-1');
    museum.begin();
    const { guest, slots } = museum.game.layout();
    museum.point('pointerdown', guest.x, guest.y - guest.size / 2);
    museum.point('pointerup', guest.x, guest.y - guest.size / 2);
    expect(museum.text('.status')).toBe(clueOf('en', current(museum.play())!));
    const { x, y, size } = slots[0]!;
    museum.point('pointerdown', x, y - size / 2);
    museum.point('pointerup', x, y - size / 2);
    expect(museum.text('.status')).toContain(tellsOf('en', museum.play().row[0]!));
    expect(museum.play().misses).toBe(0);
  });

  it('ropes off a wrong answer and leaves the thing on the trolley', async () => {
    const museum = setup('museum-2');
    museum.begin();
    const thing = current(museum.play())!;
    const no = museum.wrong();
    museum.spot(no);
    expect(museum.game.frame().slots[no]!.struck).toBe(true);
    expect(museum.text('.status')).toBe(en.missWhose.replace('{clue}', clueOf('en', thing)));
    expect(current(museum.play())).toBe(thing);
    await museum.solve();
    expect(museum.game.round().clean).toEqual([false]);
  });

  it('swaps two things with two taps or with one pull', () => {
    const museum = setup('museum-5');
    museum.begin();
    const before = [...museum.play().row];
    museum.spot(0);
    expect(museum.game.frame().slots[0]!.picked).toBe(true);
    museum.key('Escape');
    expect(museum.play().picked).toBeNull();
    museum.spot(0);
    museum.spot(1);
    expect(museum.play().row).toEqual([before[1], before[0], before[2], before[3]]);
    const { slots } = museum.game.layout();
    museum.drags(slots[0]!, slots[1]!.x, slots[1]!.y - 20);
    museum.point('pointerup', slots[1]!.x, slots[1]!.y - 20);
    expect(museum.play().row).toEqual(before);
    museum.click('.doors');
    expect(museum.text('.status')).toBe(en.missSort);
    expect(museum.game.frame().links).toHaveLength(3);
    expect(museum.phase()).toBe('play');
  });

  it('can be played with the keys', () => {
    const museum = setup('museum-7');
    museum.begin();
    const names = museum.all('.spot').map((one) => one.getAttribute('aria-label')!);
    expect(names).toHaveLength(3);
    expect(new Set(names).size).toBe(3);
    expect(names[0]).toMatch(/^Before /);
    expect(names[2]).toMatch(/^After /);
  });

  it('lets the sun rise when the time is up: only the bonus is gone', async () => {
    const museum = setup('museum-1', 'fast');
    museum.begin();
    expect(museum.root.querySelector('ui-time-track')).toBeTruthy();
    for (let n = 0; n < 200 && !museum.game.round().late; n++) await museum.wait(250);
    expect(museum.game.round()).toMatchObject({ late: true, phase: 'play', early: 0 });
    await museum.solve();
    expect(museum.game.round()).toMatchObject({ late: false, early: 0, clean: [true] });
    await museum.solve();
    expect(museum.game.round().early).toBe(1);
  });

  it('offers the hint after a while', async () => {
    const museum = setup('museum-4');
    museum.begin();
    await museum.wait(40_000);
    expect(museum.game.nextTap()).toBe(true);
    museum.click('.ask');
    expect(museum.play().helped).toBe(true);
    expect(museum.text('.status')).toBe(clueOf('en', current(museum.play())!));
  });

  it('waits with the end while the film is open', async () => {
    const museum = setup('museum-1');
    museum.begin();
    while (museum.phase() !== 'party') await museum.solve();
    museum.click('ui-play-bar .help');
    await museum.wait(12_000);
    expect(museum.game.round().complete).toBe(false);
    museum.click('ui-coach-dialog .primary');
    await museum.wait(8000);
    expect(museum.game.round().complete).toBe(true);
  });

  it('a bone of the skeleton tells something', () => {
    localStorage.setItem(
      'feenland.museum.v1',
      JSON.stringify({ version: 1, best: { 'museum-3': 100 } }),
    );
    const museum = setup('museum-3');
    museum.click('.album button');
    expect(museum.text('.tells')).toContain(en.tells3);
  });
});
