import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { RunawayPlanets } from './planets';
import type { PlanetsFrame } from './planets-frame';
import {
  type FlyPlay,
  flyTo,
  isFlight,
  isSwap,
  type PlacePlay,
  type Play,
  reaches,
  type SwapPlay,
  verdictOf,
} from './planets-game';
import { planetsTranslations } from './planets-messages';
import {
  type Body,
  fewestFlights,
  goalOf,
  pathOf,
  type Planet,
  PLANETS,
  wayBetween,
} from './planets-sky';
import { planetsStages, type Task } from './planets-stages';

const en = planetsTranslations.en;

interface Round {
  readonly tasks: readonly Task[];
  readonly at: number;
  readonly play: Play;
  readonly phase: 'look' | 'play' | 'done' | 'party';
  readonly held: Body | null;
  readonly clean: readonly boolean[];
  readonly neat: number;
  readonly quick: number;
  readonly late: boolean;
  readonly sweeps: number;
  readonly score: number;
  readonly complete: boolean;
}
interface Internals {
  round: WritableSignal<Round>;
  frame(): PlanetsFrame;
  boxCalls(): boolean;
  nextTap(): boolean;
}

/** The shortest way round everybody who is still wanted. */
function route(from: Planet, goals: readonly Planet[]): readonly Planet[] {
  if (!goals.length) return [];
  const length = (way: readonly Planet[]) =>
    way.reduce((sum, to, n) => sum + wayBetween(n ? way[n - 1]! : from, to), 0);
  return goals
    .map((to) => [
      to,
      ...route(
        to,
        goals.filter((one) => one !== to),
      ),
    ])
    .sort((a, b) => length(a) - length(b))[0]!;
}

/** Where to fly next on the shortest way over the pumps. */
function onward(play: FlyPlay): Planet | undefined {
  const { pumps, fuel, wishes } = play.task;
  const left = ({ at, fuel: rest, done }: FlyPlay) =>
    fewestFlights({ at, fuel: rest }, wishes.filter((_, n) => !done[n]).map(goalOf), pumps!, fuel);
  const now = left(play);
  if (!now) return undefined;
  return PLANETS.find(
    (to) => to !== play.at && reaches(play, to) && left(flyTo(play, to)) === now - 1,
  );
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.planets-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [RunawayPlanets],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(RunawayPlanets);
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
  const placing = () => game.round().play as PlacePlay;
  const flight = () => game.round().play as FlyPlay;
  const place = (n: number) => click(`.place[data-n="${n}"]`);
  const put = (body: Body, n: number) => {
    if (game.round().held !== body) click(`.one[data-body="${body}"]`);
    place(n);
  };
  const homeOf = (body: Body) =>
    placing().places.findIndex((one, n) => !one && verdictOf(placing().task, body, n) === 'fits');
  const fly = async (to: Planet) => {
    place(PLANETS.indexOf(to));
    await wait(2000);
  };
  const ready = async () => {
    click('.ready');
    await wait(1500);
  };
  /** Does the whole task without a mistake. */
  const solve = async () => {
    if (game.round().phase === 'look') await ready();
    const { play } = game.round();
    if (isFlight(play)) {
      const goals = play.task.wishes.filter((_, n) => !play.done[n]).map(goalOf);
      if (play.task.pumps)
        for (let next = onward(play); next; next = onward(flight())) await fly(next);
      else for (const to of route(play.at, [...new Set(goals)])) await fly(to);
    } else if (isSwap(play)) {
      const places = () => (game.round().play as SwapPlay).places;
      for (let n; (n = places().findIndex((one, at) => one !== PLANETS[at])) >= 0;) {
        const home = pathOf(places()[n]!);
        place(n);
        place(home);
      }
    } else for (const body of play.box) if (homeOf(body) >= 0) put(body, homeOf(body));
  };
  return {
    page,
    game,
    all,
    text,
    wait,
    click,
    placing,
    flight,
    place,
    put,
    homeOf,
    fly,
    ready,
    solve,
    begin: () => click('.start-dock .button'),
  };
}

describe('The Runaway Planets', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(planetsStages.map(({ stage }) => stage))(
    'level %i: everybody finds home by finger, and the album has a new card',
    async (stage) => {
      const rounds = recordedRounds();
      const space = setup(`planets-${stage}`);
      expect(space.all('.album button')).toHaveLength(0);
      space.begin();
      const { tasks } = space.game.round();
      for (const n of tasks.keys()) {
        expect(space.game.round().at).toBe(n);
        await space.solve();
        expect(space.game.round().phase).toBe('done');
        space.click('.after .primary');
      }
      expect(space.game.round()).toMatchObject({ phase: 'party', clean: tasks.map(() => true) });
      await space.wait(4000);
      expect(space.game.round().complete).toBe(true);
      expect(JSON.parse(localStorage.getItem('feenland.planets.v1')!).best).toEqual({
        [`planets-${stage}`]: tasks.length * 50,
      });
      expect(space.all('.won-picture')).toHaveLength(1);
      expect(space.text('.won-tells')).toBe(en[`tells${stage}` as 'tells1']);
      expect(rounds()).toEqual([
        { levelId: `planets-${stage}`, stars: 3, correct: tasks.length, mistakes: 0 },
      ]);
    },
  );

  it('shows everybody at home first; a planet tells something, and then the comet comes', async () => {
    const space = setup('planets-1');
    space.begin();
    expect(space.game.frame().seats.map(({ body }) => body)).toEqual(PLANETS.slice(0, 4));
    expect(space.text('.status')).toContain(en.look);
    space.place(3);
    expect(space.text('.status')).toContain('Mars');
    expect(space.all('.one')).toHaveLength(0);
    await space.ready();
    expect(space.game.round()).toMatchObject({ phase: 'play', sweeps: 1 });
    expect(space.all('.one')).toHaveLength(2);
    expect(space.game.boxCalls()).toBe(true);
  });

  it('says whether a place is too hot or too cold, and keeps the planet in the hand', () => {
    const space = setup('planets-2');
    space.begin();
    const body = space.placing().box.find((one) => space.homeOf(one) > 0 && space.homeOf(one) < 3)!;
    space.put(body, 0);
    expect(space.text('.status')).toBe(en.hot);
    expect(space.game.round().held).toBe(body);
    expect(space.game.frame().miss).toMatchObject({ body, place: 0, verdict: 'hot' });
    space.put(body, 3);
    expect(space.text('.status')).toBe(en.cold);
    space.put(body, space.homeOf(body));
    expect(space.game.round().held).toBeNull();
    for (const one of space.placing().box) space.put(one, space.homeOf(one));
    // Two wrong tries in a small task: done, but not cleanly.
    expect(space.game.round()).toMatchObject({ phase: 'done', clean: [false], score: 20 });
  });

  it('swaps two planets, and one that would help nobody goes back', () => {
    const space = setup('planets-16');
    space.begin();
    const places = () => (space.game.round().play as SwapPlay).places;
    expect(space.text('app-planets-lamps b')).toBe('2');
    const [a, b] = places().flatMap((one, n) => (one === PLANETS[n] ? [] : [n])) as [
      number,
      number,
    ];
    const other = [0, 1, 2, 3, 4, 5].find((n) => n !== a && n !== b)!;
    const before = places();
    space.place(a);
    expect(space.all(`.place[data-n="${a}"]`)[0]!.getAttribute('aria-pressed')).toBe('true');
    space.place(other);
    expect(places()).toEqual(before);
    expect([en.hot, en.cold]).toContain(space.text('.status'));
    expect(space.game.frame().miss).toMatchObject({ from: a, place: other });
    // Once more, then down again, then the right two.
    space.place(a);
    space.place(a);
    expect(space.game.round().held).toBeNull();
    space.place(a);
    space.place(b);
    expect(space.game.round()).toMatchObject({ phase: 'done', clean: [true], score: 40 });
  });

  it('says what the cloud says, and not who is inside', () => {
    const space = setup('planets-15');
    space.begin();
    const [body] = space.placing().box as [Planet];
    expect(space.all('.one app-planet')).toHaveLength(0);
    space.click(`.one[data-body="${body}"]`);
    expect(space.text('.status')).toContain('Which path is mine?');
    const name = en[`name.${body}`];
    expect(space.text('.status')).not.toContain(name);
    for (const place of space.all('button.place.open'))
      expect(place.getAttribute('aria-label')).not.toContain(name);
    const wrong = space.game
      .frame()
      .seats.findIndex(({ open }, n) => open && n !== PLANETS.indexOf(body));
    space.place(wrong);
    expect(space.game.frame().miss).toMatchObject({ body, veiled: true });
    space.place(PLANETS.indexOf(body));
    expect(space.text('.status')).toContain(name);
  });

  it('fills up at a pump on the way', async () => {
    const space = setup('planets-19');
    space.begin();
    const pump = space.game.frame().pumps[0]!;
    expect(space.text('.status')).toBe(en.fillUp);
    await space.fly(pump);
    expect(space.flight()).toMatchObject({ at: pump, fuel: space.flight().task.fuel, misses: 0 });
    expect(space.text('.status')).toBe(en.tanker);
  });

  it('counts the levels by their place, and keeps what was found before', () => {
    localStorage.setItem(
      'feenland.planets.v1',
      JSON.stringify({ version: 1, best: { 'planets-14': 100 } }),
    );
    const space = setup('planets-14');
    expect(space.page.textContent).toContain('Level 19 of 20');
    expect(space.all('.album button')).toHaveLength(1);
    expect(space.all('.album li')[18]!.querySelector('button')).toBeTruthy();
  });

  it('says whether a ring is too tight or too wide', () => {
    const space = setup('planets-7');
    space.begin();
    const { rings } = space.placing().task as { rings: readonly Body[] };
    space.put(rings.at(-1)!, 0);
    expect(space.text('.status')).toBe(en.big);
    space.put(rings[0]!, rings.length - 1);
    expect(space.text('.status')).toBe(en.small);
  });

  it('lets the box hop when a place is tapped with nothing in the hand', () => {
    localStorage.setItem('feenland.planets-guided.v1', '9');
    const space = setup('planets-6');
    space.begin();
    expect(space.game.boxCalls()).toBe(false);
    space.place(space.game.frame().seats.findIndex(({ open }) => open));
    expect(space.game.boxCalls()).toBe(true);
    expect(space.game.round().play.misses).toBe(0);
  });

  it('takes the planet back into the box with Escape', () => {
    const space = setup('planets-6');
    space.begin();
    space.click('.one');
    expect(space.game.round().held).toBeTruthy();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(space.game.round().held).toBeNull();
  });

  it('flies in any order, and a wrong landing teaches something', async () => {
    const space = setup('planets-10');
    space.begin();
    const { task } = space.flight();
    const goals = task.wishes.map(goalOf);
    const near = PLANETS.filter((one) => one !== task.from && !goals.includes(one)).sort(
      (a, b) => wayBetween(task.from, a) - wayBetween(task.from, b),
    )[0]!;
    await space.fly(near);
    expect(space.flight()).toMatchObject({ at: near, misses: 1 });
    expect(space.text('.status')).toContain(en.notHere);
    await space.solve();
    expect(space.game.round().phase).toBe('done');
  });

  it('sends the tanker when the fuel is gone, and the tour goes on', async () => {
    const space = setup('planets-13');
    space.begin();
    // To and fro until nothing on the list can be reached.
    for (let n = 0; n < 40 && !space.flight().refuels; n++) {
      const { at, fuel, task, done } = space.flight();
      const wanted = task.wishes.filter((_, k) => !done[k]).map(goalOf);
      const next = PLANETS.filter((one) => one !== at && !wanted.includes(one))
        .filter((one) => wayBetween(at, one) <= fuel)
        .sort((a, b) => wayBetween(at, a) - wayBetween(at, b))[0];
      if (next) await space.fly(next);
      await space.wait(4000);
    }
    expect(space.flight()).toMatchObject({ refuels: 1, fuel: space.flight().task.fuel });
    expect(space.text('.status')).toBe(en.tanker);
    // From the edge of the sky one full tank may not do for everybody: always to the closest one.
    for (let n = 0; n < 12 && !space.game.round().clean.length; n++) {
      const { at, task, done } = space.flight();
      const wanted = task.wishes.filter((_, k) => !done[k]).map(goalOf);
      await space.fly(wanted.sort((a, b) => wayBetween(at, a) - wayBetween(at, b))[0]!);
      await space.wait(4000);
    }
    expect(space.game.round()).toMatchObject({ clean: [false] });
  });

  it('opens the star map: a sentence, how wide they are, or names and signs', async () => {
    const path = setup('planets-6');
    path.begin();
    path.click('.map');
    expect(path.all('.label.rhyme')).toHaveLength(8);
    expect(path.text('.status')).toBe(en.mapRhyme);
    expect(path.all('.map')[0]!.disabled).toBe(true);
    await path.solve();
    // Help is fine, only the bonus for doing it alone is gone.
    expect(path.game.round()).toMatchObject({ clean: [true], neat: 0, score: 40 });
    TestBed.resetTestingModule();

    const size = setup('planets-7');
    size.begin();
    size.click('.map');
    expect(size.all('.wide')).toHaveLength(size.placing().box.length);
    TestBed.resetTestingModule();

    const fly = setup('planets-11');
    fly.begin();
    expect(fly.all('.label')).toHaveLength(0);
    expect(fly.all('.place')[0]!.getAttribute('aria-label')).not.toContain('Mercury');
    fly.click('.map');
    expect(fly.all('.label app-fact-sign')).toHaveLength(8);
  });

  it('lets the comet take the last planet along when time is up', async () => {
    const space = setup('planets-6', 'fast');
    space.begin();
    expect(space.page.querySelector('ui-time-track')).toBeTruthy();
    const [first] = space.placing().box;
    space.put(first!, space.homeOf(first!));
    const { length } = space.placing().box;
    const early = space.game.frame().near!;
    await space.wait(10_000);
    expect(space.game.frame().near!).toBeGreaterThan(early);
    await space.wait(40_000);
    expect(space.game.round()).toMatchObject({ late: true, sweeps: 1 });
    expect(space.placing().box).toHaveLength(length + 1);
    await space.solve();
    expect(space.game.round()).toMatchObject({ quick: 0, clean: [true], score: 50 });
    space.click('.after .primary');
    await space.solve();
    expect(space.game.round().quick).toBe(1);
  });

  it('offers the star map after a while', async () => {
    const space = setup('planets-6');
    space.begin();
    await space.wait(26_000);
    expect(space.game.nextTap()).toBe(true);
  });

  it('waits with the end while the film is open', async () => {
    const space = setup('planets-7');
    space.begin();
    for (let n = space.game.round().tasks.length; n > 0; n--) {
      await space.solve();
      await space.wait(5000);
    }
    space.click('ui-play-bar .help');
    await space.wait(10_000);
    expect(space.game.round().complete).toBe(false);
    space.click('ui-coach-dialog .primary');
    await space.wait(500);
    expect(space.game.round().complete).toBe(true);
  });

  it('a card of the album tells its secret again', () => {
    localStorage.setItem(
      'feenland.planets.v1',
      JSON.stringify({ version: 1, best: { 'planets-3': 100 } }),
    );
    const space = setup('planets-3');
    space.click('.album button');
    expect(space.text('.tells')).toContain(en.tells3);
  });
});
