import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { GhostHotel } from './hotel';
import type { HotelFrame } from './hotel-frame';
import type { HotelPlay } from './hotel-game';
import type { HotelLayout, Place } from './hotel-layout';
import { solved } from './hotel-letters';
import { hotelTranslations } from './hotel-messages';
import type { Spot } from './hotel-room';
import { hotelStages } from './hotel-stages';

const en = hotelTranslations.en;

interface Round {
  readonly play: HotelPlay;
  readonly phase: 'play' | 'reads' | 'puzzled' | 'glad' | 'leaves' | 'party';
  readonly clean: readonly boolean[];
  readonly early: number;
  readonly late: boolean;
  readonly score: number;
  readonly complete: boolean;
}
interface Internals {
  round: WritableSignal<Round>;
  frame(): HotelFrame;
  layout(): HotelLayout;
  carry(): unknown;
  marks(): readonly (boolean | null)[];
  beads(): readonly unknown[];
  calls(): string | null;
  shows(): unknown;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.hotel-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [GhostHotel],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(GhostHotel);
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
  const middle = ({ x, y, size }: Place) => [x, y - size * 0.45] as const;
  const tap = (place: Place) => {
    point('pointerdown', ...middle(place));
    point('pointerup', ...middle(place));
  };
  const drag = (from: Place, to: Place) => {
    const [x, y] = middle(from);
    point('pointerdown', x, y);
    point('pointermove', x + 20, y);
    point('pointermove', ...middle(to));
  };
  const until = async (...phases: Round['phase'][]) => {
    for (let n = 0; n < 80 && !phases.includes(phase()); n++) await wait(250);
    expect(phases).toContain(phase());
  };
  const bring = (thing: string, spot: Spot | null) => {
    if (play().where[thing] === spot) return;
    click(`.spot[data-thing="${thing}"]`);
    click(`.spot[data-spot="${spot ?? 'trolley'}"]`);
  };
  /** One letter, right away. */
  const solve = async () => {
    const goal = Object.entries(solved(play().letter));
    for (const [thing, spot] of goal) if (!spot) bring(thing, null);
    for (const [thing, spot] of goal) if (spot) bring(thing, spot);
    click('.bell');
    expect(phase()).toBe('reads');
    await until('glad');
    await until('play', 'party');
  };
  const wrongSpot = (thing: string) =>
    (Object.keys(game.layout().spots) as Spot[]).find((spot) => {
      const goal = Object.values(solved(play().letter));
      return !goal.includes(spot) && play().where[thing] !== spot;
    })!;
  return { game, all, text, wait, click, key, point, middle, tap, drag, play, phase, solve, bring, wrongSpot, until, root, begin: () => click('.start-dock .button') }; // prettier-ignore
}
/** Something the letter asks for. */
const wantedThing = (play: HotelPlay) =>
  Object.entries(solved(play.letter)).find(([key, spot]) => spot && play.where[key] !== spot)!;

describe('The Ghost Hotel', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(hotelStages.map(({ stage }) => stage))(
    'level %i: whoever reads well gets every star, and a guest signs the book',
    async (stage) => {
      const rounds = recordedRounds();
      const hotel = setup(`hotel-${stage}`);
      expect(hotel.all('.album button')).toHaveLength(0);
      hotel.begin();
      for (let n = 0; n < 8 && hotel.phase() !== 'party'; n++) await hotel.solve();
      const { clean, score } = hotel.game.round();
      expect(clean).toEqual(hotel.game.beads().map(() => true));
      await hotel.wait(6000);
      expect(hotel.game.round().complete).toBe(true);
      expect(JSON.parse(localStorage.getItem('feenland.hotel.v1')!).best).toEqual({
        [`hotel-${stage}`]: score,
      });
      expect(hotel.text('.won-tells')).toBe(en[`tells${stage}` as 'tells1']);
      expect(rounds()).toEqual([
        { levelId: `hotel-${stage}`, stars: 3, correct: clean.length, mistakes: 0 },
      ]);
    },
  );

  it('carries a thing from the trolley into the room and back', () => {
    const hotel = setup('hotel-1');
    hotel.begin();
    expect(hotel.game.shows()).toBeTruthy();
    const { tray, spots } = hotel.game.layout();
    const thing = hotel.game.frame().things[0]!.key;
    const [spot, place] = Object.entries(spots)[0] as [Spot, Place];
    hotel.drag(tray[0]!, place);
    expect(hotel.game.carry()).toMatchObject({ key: thing });
    expect(hotel.game.shows()).toBeNull();
    hotel.point('pointerup', ...hotel.middle(place));
    expect(hotel.game.carry()).toBeNull();
    expect(hotel.play().where[thing]).toBe(spot);
    hotel.drag(place, tray[1]!);
    hotel.point('pointerup', ...hotel.middle(tray[1]!));
    expect(hotel.play().where[thing]).toBeNull();
  });

  it('takes two taps as well: first the thing, then the place', () => {
    const hotel = setup('hotel-1');
    hotel.begin();
    const { tray, spots } = hotel.game.layout();
    const [one, two] = hotel.game.frame().things;
    const [spot, place] = Object.entries(spots)[1] as [Spot, Place];
    // An empty place before anything has been picked up: a word on what to do.
    hotel.tap(place);
    expect(hotel.text('.says')).toBe(en.untouched);
    hotel.tap(tray[0]!);
    expect(hotel.play().picked).toBe(one!.key);
    hotel.tap(tray[1]!);
    expect(hotel.play().picked).toBe(two!.key);
    hotel.key('Escape');
    expect(hotel.play().picked).toBeNull();
    hotel.tap(tray[1]!);
    hotel.tap(place);
    expect(hotel.play().where[two!.key]).toBe(spot);
    // The thing in the room can be picked up again, and goes back onto the trolley.
    hotel.tap(place);
    expect(hotel.play().picked).toBe(two!.key);
    hotel.tap(tray[1]!);
    expect(hotel.play().where[two!.key]).toBeNull();
  });

  it('does not send for the guest before anything has been done', () => {
    const hotel = setup('hotel-1');
    hotel.begin();
    hotel.click('.bell');
    expect(hotel.phase()).toBe('play');
    expect(hotel.text('.says')).toBe(en.untouched);
    expect(hotel.play().misses).toBe(0);
  });

  it('shows line by line what is not right yet, and lets the child read again', async () => {
    const hotel = setup('hotel-2');
    hotel.begin();
    await hotel.solve();
    const [thing] = wantedThing(hotel.play());
    hotel.bring(thing, hotel.wrongSpot(thing));
    hotel.click('.bell');
    expect(hotel.game.marks().every((mark) => mark === null)).toBe(true);
    await hotel.wait(1000);
    expect(hotel.game.marks().filter((mark) => mark !== null)).toHaveLength(1);
    await hotel.until('puzzled');
    expect(hotel.game.frame().guestMood).toBe('puzzled');
    await hotel.until('play');
    expect(hotel.all('.lines .wrong').length).toBeGreaterThan(0);
    // It never says where the thing belongs.
    expect(hotel.text('.says')).toMatch(/not right yet/);
    await hotel.solve();
    expect(hotel.game.round().clean).toEqual([true, false]);
  });

  it('does not take what nobody has asked for', async () => {
    const hotel = setup('hotel-1');
    hotel.begin();
    const goal = solved(hotel.play().letter);
    const [thing, spot] = wantedThing(hotel.play());
    const more = Object.keys(goal).find((key) => !goal[key])!;
    hotel.bring(thing, spot);
    hotel.bring(more, hotel.wrongSpot(more));
    hotel.click('.bell');
    await hotel.until('puzzled');
    expect(hotel.play().marks).toEqual([true]);
    expect(hotel.game.frame().things.filter(({ extra }) => extra)).toHaveLength(1);
    expect(hotel.text('.says')).toMatch(/not in the letter/);
  });

  it('underlines the words that matter, but only for whoever asks', async () => {
    const hotel = setup('hotel-5');
    hotel.begin();
    expect(hotel.all('.lines.helped')).toHaveLength(0);
    await hotel.wait(40_000);
    expect(hotel.game.calls()).toBe('ask');
    hotel.click('.ask');
    expect(hotel.all('.lines.helped .key').length).toBeGreaterThan(1);
    expect(hotel.text('.says')).toBe(en.helpWords);
    await hotel.solve();
    expect(hotel.game.round().clean).toEqual([false]);
  });

  it('can be played with the keys', () => {
    const hotel = setup('hotel-4');
    hotel.begin();
    const names = hotel.all('.spot').map((one) => one.getAttribute('aria-label')!);
    expect(new Set(names).size).toBe(names.length);
    expect(names.some((name) => name.startsWith('On the floor, place 1'))).toBe(true);
  });

  it('lets the guest in at midnight: only the bonus is gone', async () => {
    const hotel = setup('hotel-1', 'fast');
    hotel.begin();
    expect(hotel.root.querySelector('ui-time-track')).toBeTruthy();
    for (let n = 0; n < 300 && !hotel.game.round().late; n++) await hotel.wait(250);
    expect(hotel.game.round()).toMatchObject({ late: true, phase: 'play', early: 0 });
    expect(hotel.game.frame().guestMood).toBe('waits');
    await hotel.solve();
    expect(hotel.game.round()).toMatchObject({ late: false, early: 0, clean: [true] });
    await hotel.solve();
    expect(hotel.game.round().early).toBe(1);
  });

  it('goes on with a tap, but not by accident right after the bell', async () => {
    const hotel = setup('hotel-1');
    hotel.begin();
    const [thing, spot] = wantedThing(hotel.play());
    hotel.bring(thing, spot);
    hotel.click('.bell');
    await hotel.until('glad');
    hotel.point('pointerdown', 10, 10);
    expect(hotel.phase()).toBe('glad');
    await hotel.wait(1000);
    hotel.point('pointerdown', 10, 10);
    expect(hotel.phase()).toBe('leaves');
  });

  it('waits with the end while the film is open', async () => {
    const hotel = setup('hotel-1');
    hotel.begin();
    while (hotel.phase() !== 'party') await hotel.solve();
    hotel.click('ui-play-bar .help');
    await hotel.wait(12_000);
    expect(hotel.game.round().complete).toBe(false);
    hotel.click('ui-coach-dialog .primary');
    await hotel.wait(8000);
    expect(hotel.game.round().complete).toBe(true);
  });

  it('a guest in the book says something', () => {
    localStorage.setItem(
      'feenland.hotel.v1',
      JSON.stringify({ version: 1, best: { 'hotel-3': 100 } }),
    );
    const hotel = setup('hotel-3');
    hotel.click('.album button');
    expect(hotel.text('.tells')).toContain(en.tells3);
  });
});
