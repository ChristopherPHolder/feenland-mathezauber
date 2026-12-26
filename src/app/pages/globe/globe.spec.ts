import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { AroundTheWorld } from './globe';
import type { GlobeFrame } from './globe-frame';
import { bordersBetween, HOPPERS, neighboursOf } from './globe-borders';
import {
  type HopPlay,
  isHop,
  isTour,
  type OrderPlay,
  type Play,
  type TourPlay,
} from './globe-game';
import { goFrom, kmBetween, type Place } from './globe-geo';
import { globeTranslations } from './globe-messages';
import { ALBUM } from './globe-album';
import { aimOf, COUNTRY_AT, type Landmark } from './globe-places';
import { delivers, globeStages, orders, type Task, tripKm } from './globe-stages';
import { type GlobeLayout, show, type View, viewOf } from './globe-view';

const en = globeTranslations.en;

interface Round {
  readonly tasks: readonly Task[];
  readonly at: number;
  readonly play: Play;
  readonly phase: 'seek' | 'fly' | 'photo' | 'party';
  readonly shot: { readonly hit: boolean; readonly name: string } | null;
  readonly photos: number;
  readonly clean: readonly boolean[];
  readonly late: boolean;
  readonly quick: number;
  readonly score: number;
  readonly complete: boolean;
}
interface Internals {
  round: WritableSignal<Round>;
  view: WritableSignal<View>;
  size: WritableSignal<{ width: number; height: number }>;
  layout(): GlobeLayout;
  frame(): GlobeFrame;
  calls(): boolean;
  showsHand(): boolean;
}
/** The Pacific, far from everything that is asked for. */
const NOWHERE: Place = { lat: -30, lon: -130 };

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.globe-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [AroundTheWorld],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(AroundTheWorld);
  fixture.detectChanges();
  const page = fixture.nativeElement as HTMLElement;
  const game = fixture.componentInstance as unknown as Internals;
  const all = (selector: string) => [...page.querySelectorAll<HTMLButtonElement>(selector)];
  const text = (selector: string) => page.querySelector(selector)?.textContent?.trim() ?? '';
  const wait = async (ms: number) => {
    for (let t = 0; t < ms; t += 250) {
      vi.advanceTimersByTime(250);
      fixture.detectChanges();
      // Angular takes that many changes for an endless loop unless the browser gets a turn.
      await Promise.resolve();
    }
  };
  const click = (selector: string, index = 0) => {
    const button = all(selector)[index];
    if (!button) throw new Error(`No ${selector} ${index}`);
    button.click();
    fixture.detectChanges();
  };
  const zoom = () => globeStages.find(({ stage }) => `globe-${stage}` === id)!.zoom;
  const point = (kind: string, x: number, y: number) => {
    page
      .querySelector('.surface')!
      .dispatchEvent(
        new PointerEvent(kind, { bubbles: true, pointerId: 1, clientX: x, clientY: y }),
      );
    fixture.detectChanges();
  };
  /** Turns the globe there and taps it, and waits until the photo is taken. */
  const tap = async (place: Place) => {
    game.size.set({ width: 800, height: 500 });
    game.view.set(viewOf(place, zoom()));
    const { x, y } = show(place, game.view(), game.layout());
    point('pointerdown', x, y);
    point('pointerup', x, y);
    await wait(1500);
  };
  const order = () => game.round().play as OrderPlay;
  const tour = () => game.round().play as TourPlay;
  const hop = () => game.round().play as HopPlay;
  const aim = () => aimOf(order().task.goal);
  const travel = async (stop: Landmark) => {
    click('app-globe-stops button', tour().task.stops.indexOf(stop));
    await wait(2000);
  };
  const plan = () =>
    orders(tour().task.stops)
      .filter((trip) => delivers(trip, tour().task.parcel))
      .sort((a, b) => tripKm(tour().task.from, a) - tripKm(tour().task.from, b));
  /** Does the whole task without a mistake. */
  const solve = async () => {
    const { play } = game.round();
    if (isHop(play)) {
      while (hop().path.at(-1) !== hop().task.to) {
        const here = hop().path.at(-1)!;
        const { to } = hop().task;
        const next = neighboursOf(here).find(
          (one) => bordersBetween(one, to) < bordersBetween(here, to),
        )!;
        await tap(COUNTRY_AT[next]);
      }
      return;
    }
    if (!isTour(play)) {
      if (play.task.stray && !play.aboard) {
        await tap(play.task.stray.at);
        await wait(2500);
      }
      return tap(aim());
    }
    for (const stop of plan()[0]!) {
      await travel(stop);
      if (!game.round().clean[game.round().at]) await wait(3500);
    }
  };
  return {
    page,
    game,
    all,
    text,
    wait,
    click,
    point,
    tap,
    order,
    tour,
    hop,
    aim,
    travel,
    plan,
    solve,
    begin: () => click('.start-dock .button'),
  };
}

describe('Around the World', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(globeStages.map(({ stage }) => stage))(
    'level %i: every place is found by finger, and the album has a new photo',
    async (stage) => {
      const rounds = recordedRounds();
      const trip = setup(`globe-${stage}`);
      expect(trip.all('.album button')).toHaveLength(0);
      trip.begin();
      const { tasks } = trip.game.round();
      for (const n of tasks.keys()) {
        expect(trip.game.round().at).toBe(n);
        await trip.solve();
        expect(trip.game.round()).toMatchObject({ phase: 'photo', shot: { hit: true } });
        trip.click('.after .primary');
        await trip.wait(1000);
      }
      expect(trip.game.round()).toMatchObject({ phase: 'party', clean: tasks.map(() => true) });
      await trip.wait(4000);
      expect(trip.game.round().complete).toBe(true);
      expect(JSON.parse(localStorage.getItem('feenland.globe.v1')!).best).toEqual({
        [`globe-${stage}`]: tasks.length * 20,
      });
      expect(trip.all('.won-picture')).toHaveLength(1);
      expect(trip.text('.won-tells')).not.toBe('');
      expect(rounds()).toEqual([
        { levelId: `globe-${stage}`, stars: 3, correct: tasks.length, mistakes: 0 },
      ]);
    },
  );

  it('has another photo in the album for every level', () => {
    expect(new Set(ALBUM).size).toBe(globeStages.length);
  });

  it('shows who lives where the balloon came down, and the search goes on', async () => {
    const trip = setup('globe-6');
    trip.begin();
    expect(trip.text('.status')).toBe(en['ask.animal']);
    const { home } = { home: trip.aim() };
    await trip.tap(home.lon > 60 && home.lat > 0 ? { lat: -10, lon: -55 } : { lat: 33, lon: 104 });
    expect(trip.game.round()).toMatchObject({ phase: 'photo', shot: { hit: false }, clean: [] });
    expect(trip.text('.status')).toContain('Look');
    expect(trip.all('.photo')).toHaveLength(1);
    await trip.wait(4000);
    expect(trip.game.round()).toMatchObject({ phase: 'seek', shot: null, photos: 1 });
    // What was seen stays written there.
    expect(trip.all('.label.miss')).toHaveLength(1);
    await trip.solve();
    expect(trip.game.round()).toMatchObject({ clean: [false], score: 10 });
  });

  it('says which way to go on when a country is not hit', async () => {
    const trip = setup('globe-11');
    trip.begin();
    const { lat } = trip.aim();
    await trip.tap(lat > 50 ? { lat: 42, lon: 13 } : { lat: 65, lon: 17 });
    expect(trip.text('.status')).toMatch(lat > 50 ? /north/i : /south/i);
    expect(trip.text('.status')).toContain('km');
  });

  it('turns under a finger, and turning is not a tap', () => {
    const trip = setup('globe-6');
    trip.begin();
    expect(trip.game.showsHand()).toBe(true);
    const before = trip.game.view();
    trip.game.size.set({ width: 800, height: 500 });
    trip.point('pointerdown', 400, 250);
    trip.point('pointermove', 340, 250);
    trip.point('pointermove', 280, 250);
    trip.point('pointerup', 280, 250);
    expect(trip.game.view().lon).toBeGreaterThan(before.lon);
    expect(trip.game.round()).toMatchObject({ phase: 'seek', photos: 0 });
    expect(trip.game.showsHand()).toBe(false);
  });

  it('only knocks when the sky beside the globe is tapped', async () => {
    const trip = setup('globe-6');
    trip.begin();
    trip.game.size.set({ width: 800, height: 500 });
    trip.point('pointerdown', 4, 4);
    trip.point('pointerup', 4, 4);
    expect(trip.text('.status')).toBe(en.sky);
    expect(trip.game.round()).toMatchObject({ phase: 'seek', photos: 0 });
  });

  it('is played with the keys as well', async () => {
    const trip = setup('globe-4');
    trip.begin();
    const surface = trip.page.querySelector('.surface')!;
    const press = (key: string) =>
      surface.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    const { lon } = trip.game.view();
    press('ArrowRight');
    await trip.wait(250);
    expect(trip.game.view().lon).toBe(lon + 12);
    // It says what lies under the mark in the middle.
    expect(trip.page.querySelector('.board .sr-only')!.textContent).toContain('You are');
    trip.game.view.set(viewOf(trip.aim(), 'world'));
    press('Enter');
    await trip.wait(1500);
    expect(trip.game.round()).toMatchObject({ phase: 'photo', clean: [true] });
  });

  it('lets a tap on somebody who stands there find them', async () => {
    const trip = setup('globe-1');
    trip.begin();
    const { goal } = trip.order().task as { goal: { animal: string } };
    trip.game.size.set({ width: 800, height: 500 });
    trip.game.view.set(viewOf(trip.aim(), 'world'));
    await trip.wait(250);
    trip.click(`.pin[data-subject="${goal.animal}"]`);
    await trip.wait(1500);
    expect(trip.game.round()).toMatchObject({ phase: 'photo', clean: [true] });
  });

  it('marks three places when asked, and by itself after three wrong tries', async () => {
    const trip = setup('globe-4');
    trip.begin();
    trip.game.size.set({ width: 800, height: 500 });
    expect(trip.order().guide).toBeNull();
    trip.click('.guide');
    expect(trip.order().guide).toHaveLength(3);
    expect(trip.text('.status')).toBe(en.guideMarks);
    // It is a help: the photo is in the album, but not found alone.
    await trip.solve();
    expect(trip.game.round()).toMatchObject({ clean: [false], score: 10 });
    trip.click('.after .primary');
    await trip.wait(1000);
    for (let n = 0; n < 3; n++) {
      expect(trip.order().guide).toBeNull();
      await trip.tap(NOWHERE);
      await trip.wait(4000);
    }
    expect(trip.order().guide).toHaveLength(3);
  });

  it('goes back to the start with a full tank when the gas does not last', async () => {
    const trip = setup('globe-14');
    trip.begin();
    const task = trip.tour().task;
    expect(trip.game.showsHand()).toBe(false);
    for (const stop of trip.plan().at(-1)!) {
      if (trip.tour().refills) break;
      await trip.travel(stop);
      await trip.wait(7000);
    }
    expect(trip.tour()).toMatchObject({ refills: 1, gas: task.gas, done: [], at: task.from });
    await trip.solve();
    expect(trip.game.round()).toMatchObject({ clean: [false], score: 10 });
  });

  it('looks for the one who got lost first, and takes them home', async () => {
    const trip = setup('globe-15');
    trip.begin();
    const { task } = trip.order();
    const { animal } = task.goal as { animal: string };
    // Nobody says yet who it is: not the card, and not the words for a screen reader.
    expect(trip.text('app-globe-order strong')).toBe(en.whoLost);
    expect(trip.text('.status')).toBe(en['ask.stray']);
    await trip.wait(500);
    trip.game.size.set({ width: 800, height: 500 });
    trip.game.view.set(viewOf(task.stray!.at, 'world'));
    await trip.wait(250);
    trip.click(`.pin[data-subject="${animal}"]`);
    await trip.wait(4000);
    expect(trip.game.round()).toMatchObject({ phase: 'seek', play: { aboard: true }, photos: 0 });
    expect(trip.text('.status')).toBe(en['ask.home']);
    expect(trip.text('app-globe-order strong')).not.toBe(en.whoLost);
    // Nobody is left where it stood.
    expect(trip.all(`.pin[data-subject="${animal}"]`)).toHaveLength(0);
    await trip.tap(trip.aim());
    expect(trip.game.round()).toMatchObject({ phase: 'photo', clean: [true], score: 20 });
  });

  it('draws another ring from every place where the suitcase is not', async () => {
    const trip = setup('globe-18');
    trip.begin();
    trip.game.size.set({ width: 800, height: 500 });
    const { goal } = trip.order().task as { goal: { from: Place; at: Place } };
    trip.game.view.set(viewOf(goal.from, 'world'));
    await trip.wait(250);
    expect(trip.all('app-globe-lines .ring')).toHaveLength(1);
    for (const n of [1, 2]) {
      await trip.tap(goFrom(goal.from, 120 * n, kmBetween(goal.from, goal.at)));
      if (trip.order().landings.at(-1)!.hit) return;
      await trip.wait(4500);
      expect(trip.order().landings).toHaveLength(n);
      expect(trip.game.frame()).toBeTruthy();
      expect(trip.all('app-globe-lines .ring').length).toBeGreaterThan(0);
    }
    // Listening is no mistake.
    await trip.solve();
    expect(trip.game.round()).toMatchObject({ clean: [true], score: 20 });
  });

  it('flies over one border at a time, and starts again when the pass is full', async () => {
    const trip = setup('globe-19');
    trip.begin();
    const { task } = trip.hop();
    const far = HOPPERS.find((one) => bordersBetween(task.from, one) > 2)!;
    await trip.tap(COUNTRY_AT[far]);
    expect(trip.hop()).toMatchObject({ path: [task.from], refills: 0 });
    // To and fro until every page has its stamp.
    const there = neighboursOf(task.from).find((one) => one !== task.to)!;
    for (let n = 0; n < task.stamps && !trip.hop().refills; n++) {
      await trip.tap(COUNTRY_AT[n % 2 ? task.from : there]);
    }
    await trip.wait(5000);
    expect(trip.hop()).toMatchObject({ path: [task.from], refills: 1 });
    await trip.solve();
    expect(trip.game.round()).toMatchObject({ phase: 'photo', clean: [false], score: 10 });
  });

  it('does not fly to where the parcel is wanted before it is on board', async () => {
    const trip = setup('globe-20');
    trip.begin();
    const { parcel, from } = trip.tour().task;
    await trip.travel(parcel!.to);
    expect(trip.tour()).toMatchObject({ at: from, done: [], refills: 0 });
    expect(trip.text('.status')).toMatch(/parcel/i);
    await trip.travel(parcel!.from);
    await trip.wait(4000);
    expect(trip.tour().done).toEqual([parcel!.from]);
  });

  it('gets dark when time is up: no bonus, and the search goes on', async () => {
    const trip = setup('globe-6', 'fast');
    trip.begin();
    expect(trip.page.querySelector('ui-time-track')).toBeTruthy();
    const early = trip.game.frame().dark;
    await trip.wait(6000);
    expect(trip.game.frame().dark).toBeGreaterThan(early);
    await trip.wait(12_000);
    expect(trip.game.round()).toMatchObject({ late: true, phase: 'seek' });
    await trip.solve();
    expect(trip.game.round()).toMatchObject({ quick: 0, clean: [true], score: 20 });
    trip.click('.after .primary');
    await trip.wait(500);
    await trip.solve();
    expect(trip.game.round().quick).toBe(1);
  });

  it('offers the travel guide after a while', async () => {
    const trip = setup('globe-6');
    trip.begin();
    expect(trip.game.calls()).toBe(false);
    await trip.wait(26_000);
    expect(trip.game.calls()).toBe(true);
  });

  it('waits with the end while the film is open', async () => {
    const trip = setup('globe-3');
    trip.begin();
    for (let n = trip.game.round().tasks.length; n > 0; n--) {
      await trip.solve();
      if (n > 1) await trip.wait(8000);
    }
    trip.click('ui-play-bar .help');
    await trip.wait(12_000);
    expect(trip.game.round().phase).toBe('photo');
    trip.click('ui-coach-dialog .primary');
    await trip.wait(5000);
    expect(trip.game.round().complete).toBe(true);
  });

  it('a photo of the album tells its story again', () => {
    localStorage.setItem(
      'feenland.globe.v1',
      JSON.stringify({ version: 1, best: { 'globe-3': 100 } }),
    );
    const trip = setup('globe-3');
    trip.click('.album button');
    expect(trip.text('.tells').length).toBeGreaterThan(20);
  });
});
