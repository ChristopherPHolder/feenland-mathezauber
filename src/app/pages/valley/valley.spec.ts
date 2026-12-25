import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LANDS } from '../../core/valley/lands';
import { TripStore } from '../../core/valley/trip-store';
import { ValleyStore } from '../../core/valley/valley-store';
import { VoyageStore } from '../../core/valley/voyage-store';
import { ValleyPage } from './valley';
import { VALLEY_NAMES } from './valley-names';

const seed = (valley: object) =>
  localStorage.setItem(
    'feenland.valley.v1',
    JSON.stringify({
      version: 1,
      started: true,
      seeds: 0,
      lands: {},
      box: {},
      friends: [],
      ...valley,
    }),
  );
const patches = (...things: (string | null)[]) =>
  Array.from({ length: 10 }, (_, index) => things[index] ?? null);

describe('the Dragon Valley page', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });
  afterEach(() => TestBed.resetTestingModule());

  function open() {
    const fixture = TestBed.createComponent(ValleyPage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const button = (label: string | RegExp) => {
      const found = [...element.querySelectorAll('button')].find((one) => {
        const name = one.getAttribute('aria-label') ?? one.textContent.trim();
        return typeof label === 'string' ? name === label : label.test(name);
      });
      if (!found) throw new Error(`no button ${label}`);
      return found;
    };
    const tap = (label: string | RegExp) => {
      button(label).click();
      fixture.detectChanges();
    };
    return { element, button, tap, store: TestBed.inject(ValleyStore) };
  }

  it('gives a new child seeds to start with', () => {
    const { store } = open();
    expect(store.seeds()).toBeGreaterThan(0);
  });

  it('plants what a friend wishes for with one tap, and the friend moves in', () => {
    seed({ seeds: 5 });
    const { element, tap, store } = open();
    tap('Plant: Flowers. 2 star seeds.');
    tap('Plant: Berry bush. 3 star seeds.');
    expect(store.seeds()).toBe(0);
    tap('Somebody is hiding here. Who is it?');
    expect(store.friends()).toEqual(['bunny']);
    expect(element.textContent).toContain('Bunny lives in your valley now.');
    tap('Lovely!');
    expect(element.textContent).toContain('1/16');
  });

  it('says how many seeds are missing, and takes none', () => {
    seed({ seeds: 1 });
    const { element, tap, store } = open();
    tap('Free place 1');
    tap('Plant: Beehive. 6 star seeds.');
    expect(store.seeds()).toBe(1);
    expect(element.querySelector('[role="status"]')!.textContent).toContain('5 more star seeds');
  });

  it('moves a thing and puts it into the box, from where it grows again for nothing', () => {
    seed({ lands: { meadow: patches('pond') } });
    const { tap, store } = open();
    tap('Pond, place 1');
    tap('Move');
    tap('Free place 6');
    expect(store.valley().lands.meadow![5]).toBe('pond');
    tap('Pond, place 6');
    tap('Put in the box');
    expect(store.valley().box.pond).toBe(1);
    tap('Free place 2');
    tap('Plant: Pond. From your box.');
    expect(store.valley().lands.meadow![1]).toBe('pond');
    expect(store.seeds()).toBe(0);
  });

  it('says hello to the friends from the album', () => {
    seed({ friends: ['frog', 'frog-gold'] });
    const { element, tap } = open();
    tap(/2 of 16 friends/);
    tap(/Golden Frog/);
    expect(element.textContent).toContain('Golden Frog is happy to see you!');
  });

  it('pets the visiting dragons from the album too', () => {
    localStorage.setItem(
      'feenland.hatchery',
      JSON.stringify({ version: 1, egg: 'fern', warmth: 0, hatched: ['ember'] }),
    );
    seed({});
    const { element, tap } = open();
    tap(/0 of 16 friends/);
    const dragon = element.querySelector<HTMLButtonElement>('.album button')!;
    expect(dragon.textContent.trim()).not.toBe('');
    tap(dragon.textContent.trim());
    expect(element.textContent).toContain('is happy to see you!');
  });

  it('sends a dragon off, and opens its postcard when the stars have brought it back', () => {
    localStorage.setItem(
      'feenland.hatchery',
      JSON.stringify({ version: 1, egg: 'fern', warmth: 0, hatched: ['ember', 'splash'] }),
    );
    seed({});
    const { element, tap } = open();
    const trips = TestBed.inject(TripStore);
    tap('Dragon trips');
    tap(/^Fly to: /);
    const { place, needed } = trips.out()!;
    expect(element.textContent).toContain('is on the way to');
    trips.travel(needed);
    TestBed.tick();
    tap(/Open the postcard/);
    expect(element.textContent).toContain('Greetings from');
    expect(trips.cards()).toEqual([{ place, dragon: expect.any(String) }]);
    expect(trips.globe()).toBe(place);
    tap(/^Postcards: 1 of /);
    expect(element.querySelectorAll('app-trip-panel .album li')).toHaveLength(1);
  });

  it('builds the ship piece by piece, and sails to the next land and back', () => {
    seed({ friends: ['bunny'], lands: { lagoon: patches('shells', 'sandcastle') } });
    const { element, tap } = open();
    const voyage = TestBed.inject(VoyageStore);
    voyage.build(24);
    TestBed.tick();
    tap('The flying ship: 24 of 25 pieces');
    expect(element.textContent).toContain('Sunny lagoon');
    expect(element.textContent).not.toContain('Set sail!');
    voyage.build(3);
    TestBed.tick();
    vi.useFakeTimers();
    try {
      tap(/Set sail!/);
      expect(voyage.here()).toBe('meadow');
      vi.runAllTimers();
      TestBed.tick();
      expect(voyage.here()).toBe('lagoon');
      expect(element.textContent).toContain('Hello, new land!');
      tap('Look around');
      // Another land, other friends; what the ship did not need starts the next one.
      expect(element.textContent).toContain('0/16');
      tap('Somebody is hiding here. Who is it?');
      expect(element.textContent).toContain('Crab lives in your valley now.');
      tap('The flying ship: 2 of 40 pieces');
      tap('Go to: Green meadow');
      vi.runAllTimers();
      TestBed.tick();
      expect(voyage.here()).toBe('meadow');
      expect(element.textContent).toContain('1/16');
    } finally {
      vi.useRealTimers();
    }
  });

  it('has a name in every language and an emoji for every thing and creature', () => {
    for (const land of LANDS)
      for (const { id } of [land, ...land.things, ...land.creatures]) {
        expect(VALLEY_NAMES[id], id).toHaveLength(5);
        for (const text of VALLEY_NAMES[id]) expect(text, id).toBeTruthy();
      }
  });
});
