import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { WetPaint } from './paint';
import type { PaintFrame } from './paint-frame';
import type { PaintPlay } from './paint-game';
import { type PaintLayout, pointOn } from './paint-layout';
import { paintTranslations } from './paint-messages';
import { canBeDone, drive, openStreets, type Point, solve, type Town } from './paint-net';
import { potOf } from './paint-pots';
import { paintStages } from './paint-stages';

const en = paintTranslations.en;

interface Round {
  readonly play: PaintPlay;
  readonly towns: readonly Town[];
  readonly phase: 'play' | 'glad' | 'leaves' | 'party';
  readonly clean: readonly boolean[];
  readonly early: number;
  readonly late: boolean;
  readonly score: number;
  readonly complete: boolean;
}
interface Internals {
  round: WritableSignal<Round>;
  frame(): PaintFrame;
  layout(): PaintLayout;
  beads(): readonly unknown[];
  calls(): string | null;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.paint-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [WetPaint],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(WetPaint);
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
  const point = (type: string, { x, y }: Point) => {
    const event = new MouseEvent(type, { clientX: x, clientY: y, bubbles: true, button: 0 });
    Object.assign(event, { pointerId: 1, pointerType: 'touch' });
    root.querySelector('.glass')!.dispatchEvent(event);
    fixture.detectChanges();
  };
  const tap = (place: Point) => {
    point('pointerdown', place);
    point('pointerup', place);
  };
  const until = async (...phases: Round['phase'][]) => {
    for (let n = 0; n < 80 && !phases.includes(phase()); n++) await wait(250);
    expect(phases).toContain(phase());
  };
  const spot = (name: string) => click(`.spot[data-spot="${name}"]`);
  /** One town, right away. */
  const paintAll = async () => {
    const way = solve(play())!;
    if (play().town.choice && play().chosen === null) spot(`street ${way.chosen}`);
    if (play().at.includes(null)) spot(`start ${way.trail[0]!.from}`);
    for (const { street, truck } of way.trail) {
      if (play().turn !== truck) spot(`truck ${truck}`);
      spot(`street ${street}`);
    }
    expect(play().solved).toBe(true);
    await until('glad');
    await until('play', 'party');
  };
  /** Drives into the trap: every time where there is no way on afterwards. */
  const getStuck = () => {
    while (!play().stuck) {
      const streets = openStreets(play(), 0);
      spot(`street ${streets.find((n) => !canBeDone(drive(play(), 0, n))) ?? streets[0]!}`);
    }
  };
  return { game, all, text, wait, click, key, point, tap, play, phase, paintAll, getStuck, spot, until, root, begin: () => click('.start-dock .button') }; // prettier-ignore
}

describe('Wet Paint!', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(paintStages.map(({ stage }) => stage))(
    'level %i: whoever plans well gets every star, and a pot of paint',
    async (stage) => {
      const rounds = recordedRounds();
      const page = setup(`paint-${stage}`);
      expect(page.all('.album button')).toHaveLength(0);
      page.begin();
      for (let n = 0; n < 8 && page.phase() !== 'party'; n++) await page.paintAll();
      const { clean, score } = page.game.round();
      expect(clean).toEqual(page.game.beads().map(() => true));
      await page.wait(6000);
      expect(page.game.round().complete).toBe(true);
      expect(JSON.parse(localStorage.getItem('feenland.paint.v1')!).best).toEqual({
        [`paint-${stage}`]: score,
      });
      expect(page.text('.won-tells')).toBe(en[`tells${stage}` as 'tells1']);
      expect(rounds()).toEqual([
        { levelId: `paint-${stage}`, stars: 3, correct: clean.length, mistakes: 0 },
      ]);
    },
  );

  it('drives to the corner that is tapped, and says why not to another', () => {
    const page = setup('paint-1');
    page.begin();
    const { corners } = page.game.layout();
    const from = page.play().at[0]!;
    const [step] = solve(page.play())!.trail;
    page.tap(corners[step!.to]!);
    expect(page.play().at).toEqual([step!.to]);
    expect(page.text('.note')).toMatch(/Still white/);
    page.tap(corners[from]!);
    expect(page.text('.note')).toBe(en.wetPaint);
    expect(page.play().trail).toHaveLength(1);
    page.click('.back');
    expect(page.play().at).toEqual([from]);
    expect(page.all('.back')[0]!.getAttribute('aria-disabled')).toBe('true');
  });

  it('paints a whole town with one long stroke of the finger', () => {
    const page = setup('paint-5');
    page.begin();
    const { town } = page.play();
    const { trail } = solve(page.play())!;
    const at = page.game.layout();
    page.point('pointerdown', at.corners[trail[0]!.from]!);
    for (const { street, from } of trail)
      for (let n = 1; n <= 10; n++) {
        const t = town.streets[street]!.a === from ? n / 10 : 1 - n / 10;
        page.point('pointermove', pointOn(at, town.streets[street]!, t));
      }
    expect(page.play().solved).toBe(true);
  });

  it('is stuck, goes back or washes everything off, and gets fewer points', async () => {
    const page = setup('paint-2');
    page.begin();
    await page.paintAll();
    page.getStuck();
    expect(page.game.calls()).toBe('back');
    expect(page.game.frame()).toMatchObject({ mood: 'stuck', next: [] });
    expect(page.text('.note')).toBe(en.stuck);
    page.key('Backspace');
    expect(page.play().stuck).toBe(false);
    page.click('.wash');
    expect(page.play().trail).toEqual([]);
    await page.paintAll();
    expect(page.game.round().clean).toEqual([true, false]);
  });

  it('counts the white streets at the corners, but only for whoever asks', async () => {
    const page = setup('paint-4');
    page.begin();
    expect(page.all('.count')).toHaveLength(0);
    await page.wait(40_000);
    expect(page.game.calls()).toBe('ask');
    page.click('.ask');
    expect(page.all('.count')).toHaveLength(page.play().town.corners.length);
    expect(page.text('.note')).toBe(en.helpCounts);
    await page.paintAll();
    expect(page.game.round().clean).toEqual([false]);
  });

  it('shows the number of the place in the game, and keeps the pot of the level', () => {
    const at = paintStages.findIndex(({ stage }) => stage === 15) + 1;
    const page = setup('paint-15');
    expect(page.root.textContent).toContain(`Level ${at} of ${paintStages.length}`);
    expect(page.text('[aria-current="page"]')).toBe(`${at}`);
  });

  it('says of every special street why it has to wait', () => {
    for (const [id, asks] of [
      ['paint-15', en.askLast],
      ['paint-17', en.askColors],
      ['paint-18', en.askKey],
      ['paint-19', en.askTunnel],
      ['paint-20', en.askPlank],
    ] as const) {
      // prettier-ignore
      const page = setup(id);
      page.begin();
      expect(page.text('.note'), id).toBe(asks);
      TestBed.resetTestingModule();
    }
  });

  it('shows whose turn the colours are, and that the key was fetched', async () => {
    const page = setup('paint-17');
    page.begin();
    const says = () => page.root.querySelector('.two')!.getAttribute('aria-label');
    const first = says();
    page.spot(`street ${solve(page.play())!.trail[0]!.street}`);
    expect(new Set([first, says()])).toEqual(new Set([en.redNext, en.blueNext]));
    TestBed.resetTestingModule();
    const gate = setup('paint-18');
    gate.begin();
    const key = () => gate.root.querySelector('.thing')!.getAttribute('aria-label');
    expect(key()).toBe(en.keyAway);
    for (const { street } of solve(gate.play())!.trail) {
      gate.spot(`street ${street}`);
      if (key() === en.keyHere) break;
    }
    expect(key()).toBe(en.keyHere);
    expect(gate.text('.note')).toBe(en.keyGot);
  });

  it('means the truck that is tapped, and the street that is nearer', () => {
    const page = setup('paint-9');
    page.begin();
    const at = page.game.layout();
    const { town, at: corners } = page.play();
    page.tap(at.corners[corners[1]!]!);
    expect(page.play().turn).toBe(1);
    const street = openStreets(page.play(), 1)[0]!;
    page.tap(pointOn(at, town.streets[street]!, town.streets[street]!.a === corners[1] ? 0.6 : 0.4)); // prettier-ignore
    expect(page.play().trail).toMatchObject([{ street, truck: 1 }]);
  });

  it('can be played with the keys', () => {
    const page = setup('paint-1');
    page.begin();
    const names = page.all('.spot').map((one) => one.getAttribute('aria-label')!);
    expect(names.length).toBeGreaterThan(1);
    expect(new Set(names).size).toBe(names.length);
    for (const name of ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown']) page.key(name);
    expect(page.play().trail.length).toBeGreaterThan(0);
  });

  it('rains when the time is up: only the bonus is gone', async () => {
    const page = setup('paint-1', 'fast');
    page.begin();
    expect(page.root.querySelector('ui-time-track')).toBeTruthy();
    for (let n = 0; n < 300 && !page.game.round().late; n++) await page.wait(250);
    expect(page.game.round()).toMatchObject({ late: true, phase: 'play', early: 0 });
    expect(page.game.frame().rains).toBe(true);
    await page.paintAll();
    expect(page.game.round()).toMatchObject({ late: false, early: 0, clean: [true] });
    await page.paintAll();
    expect(page.game.round().early).toBe(1);
  });

  it('goes on with a tap, but not by accident right after the last street', async () => {
    const page = setup('paint-1');
    page.begin();
    for (const { street } of solve(page.play())!.trail) page.spot(`street ${street}`);
    await page.until('glad');
    page.point('pointerdown', { x: 10, y: 10 });
    expect(page.phase()).toBe('glad');
    await page.wait(1000);
    page.point('pointerdown', { x: 10, y: 10 });
    expect(page.phase()).toBe('leaves');
  });

  it('waits with the end while the film is open', async () => {
    const page = setup('paint-1');
    page.begin();
    while (page.phase() !== 'party') await page.paintAll();
    page.click('ui-play-bar .help');
    await page.wait(12_000);
    expect(page.game.round().complete).toBe(false);
    page.click('ui-coach-dialog .primary');
    await page.wait(8000);
    expect(page.game.round().complete).toBe(true);
  });

  it('paints the truck in the colour of the pot that is tapped', () => {
    localStorage.setItem(
      'feenland.paint.v1',
      JSON.stringify({ version: 1, best: { 'paint-3': 100 }, worn: null }),
    );
    const page = setup('paint-3');
    page.click('.album button');
    expect(page.game.frame().truck).toBe(potOf(3));
    expect(page.all('.album button')[0]!.getAttribute('aria-pressed')).toBe('true');
    expect(page.text('.tells')).toContain(en.pot3);
  });
});
