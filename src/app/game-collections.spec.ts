import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { WORLD_CATALOG } from './core/catalog';
import type { Locale } from './core/messages';
import { french } from './core/french';
import { worlds } from './game-catalog';
import { gameCollections } from './game-collections';
import { COLLECTION_NAMES } from './pages/treasures/treasure-messages';

const LOCALES: readonly Locale[] = ['en', 'de', 'es', 'fr'];

/** Every game folder with a collection on its start screen, its game and the row's heading. */
const ROWS: Readonly<Record<string, readonly [game: string, heading: string | null]>> = {
  bakery: ['bakery', 'menuBoard'],
  bridge: ['beaver-bridge', 'friendRow'],
  calendar: ['calendar-house', 'houseRow'],
  clock: ['clock-tower', 'balconyTitle'],
  crocodile: ['compare-crocodile', 'hats'],
  drums: ['mushroom-drums', 'bandTitle'],
  express: ['riddle-express', 'lineRow'],
  fair: ['wishing-fair', 'parkRow'],
  ferry: ['penguin-ferry', 'albumRow'],
  carpet: ['flying-carpets', 'albumRow'],
  dive: ['deep-dive', 'albumRow'],
  turtle: ['turtle-land', 'albumRow'],
  jam: ['caterpillar-jam', 'albumRow'],
  wash: ['washing-day', 'albumRow'],
  awake: ['who-is-awake', 'albumRow'],
  planets: ['runaway-planets', 'albumRow'],
  globe: ['around-the-world', 'albumRow'],
  robots: ['sleepy-robots', 'albumRow'],
  dig: ['meerkat-dig', 'albumRow'],
  snow: ['snow-dogs', 'albumRow'],
  nuts: ['nut-machine', 'albumRow'],
  ball: ['butterfly-ball', 'albumRow'],
  picky: ['picky-monsters', 'albumRow'],
  popup: ['popup-book', 'albumRow'],
  xray: ['xray-clinic', 'albumRow'],
  wild: ['little-wilderness', 'albumRow'],
  volt: ['dark-dollhouse', 'albumRow'],
  museum: ['time-museum', 'albumRow'],
  hotel: ['ghost-hotel', 'albumRow'],
  paint: ['wet-paint', 'albumRow'],
  maze: ['wandering-library', 'albumRow'],
  farm: ['growing-farm', 'albumRow'],
  agent: ['agent-chameleon', 'albumRow'],
  ray: ['sunbeam-palace', 'albumRow'],
  cogs: ['music-box', 'albumRow'],
  tub: ['bathtub-harbour', 'albumRow'],
  fireworks: ['fireworks', 'bookTitle'],
  // Its row holds more than the jar; the treasures page counts the jar.
  garden: ['hundred-garden', null],
  glass: ['glass-workshop', 'galleryTitle'],
  gondola: ['gondola', 'villageTitle'],
  lake: ['lantern-lake', 'lightsRow'],
  // Its heading carries the child's own name.
  market: ['market', null],
  meadow: ['meadow', 'guideTitle'],
  mine: ['gem-mine', 'roomTitle'],
  // Its texts are the app's own.
  'number-wall': ['number-walls', null],
  pasture: ['dragon-meadows', 'hillRow'],
  picnic: ['picnic', 'friendsTitle'],
  post: ['dragon-post', 'albumRow'],
  scales: ['scales', 'feastTable'],
  'star-catcher': ['star-catcher', 'collectionTitle'],
  suitcase: ['pack-my-suitcase', 'stickerRow'],
  theatre: ['story-theatre', 'posterRow'],
  weaver: ['pattern-weaver', 'hallRow'],
};

const sources = import.meta.glob<string>(
  ['./pages/*/*.html', './pages/*/*.ts', '!./pages/**/*.spec.ts'],
  { eager: true, query: '?raw', import: 'default' },
);
const folder = (path: string) => path.split('/')[2]!;

function collections() {
  TestBed.configureTestingModule({
    providers: [{ provide: WORLD_CATALOG, useValue: worlds }],
  });
  return TestBed.runInInjectionContext(gameCollections);
}
const save = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value));

describe('the collections of every game', () => {
  beforeEach(() => localStorage.clear());

  it('has one for every game, in the order of the catalog', () => {
    const games = worlds.filter(({ id }) => id !== 'school').flatMap(({ chapters }) => chapters);
    expect(collections().map(({ game }) => game)).toEqual(games.map(({ id }) => id));
  });

  it('starts empty, with something to find everywhere', () => {
    for (const { game, have, total } of collections()) {
      expect(have(), game).toBe(0);
      if (total !== null) expect(total, game).toBeGreaterThan(3);
    }
  });

  it('knows every collection a start screen shows', () => {
    const shown = new Set(
      Object.entries(sources)
        .filter(([, source]) => source.includes('<ui-collection-row'))
        .map(([path]) => folder(path)),
    );
    // A new game with a collection: add it to `game-collections.ts`, to the names, and here.
    expect([...shown].sort()).toEqual(Object.keys(ROWS).sort());
    const stars = new Map(
      worlds.flatMap(({ chapters }) => chapters).map(({ id, levels }) => [id, levels.length * 3]),
    );
    const totals = new Map(collections().map(({ game, total }) => [game, total]));
    // None of them falls back to counting stars. The lake just happens to have as many lights.
    for (const [game] of Object.values(ROWS))
      if (game !== 'lantern-lake') expect(totals.get(game), game).not.toBe(stars.get(game));
  });

  it('calls each by the name on its own start screen', async () => {
    const modules = import.meta.glob<Record<string, unknown>>('./pages/*/*-messages.ts');
    const texts = async (name: string, heading: string) => {
      for (const [path, load] of Object.entries(modules)) {
        if (folder(path) !== name) continue;
        for (const table of Object.values(await load())) {
          const all = table as Partial<Record<Locale, Record<string, string>>> | null;
          if (all?.de?.[heading]) return LOCALES.map((locale) => all[locale]?.[heading]);
        }
      }
      return undefined;
    };
    for (const [name, [game, heading]] of Object.entries(ROWS)) {
      const names = LOCALES.map((locale) => COLLECTION_NAMES[locale][game]);
      expect(names.every(Boolean), game).toBe(true);
      if (heading) expect(french(names), game).toEqual(await texts(name, heading));
    }
  });

  it('counts what the games have saved', () => {
    save('feenland.lake.v1', {
      version: 1,
      best: {},
      lights: { 'lake-1': ['frog', 'owl'], 'lake-4': ['otter'] },
    });
    save('feenland.progress', {
      version: 1,
      completed: ['crocodile-1', 'dragon-duel-1', 'dragon-duel-2', 'dragon-duel-3', 'potion-1'],
      stars: { 'crocodile-1': 3, 'dragon-duel-1': 1, 'dragon-duel-2': 2, 'potion-1': 2 },
      mastered: [],
      chapters: [],
      explored: [],
    });
    const have = Object.fromEntries(collections().map((one) => [one.game, one.have()]));
    expect(have).toMatchObject({
      'lantern-lake': 3,
      'compare-crocodile': 1,
      // The third was won before stars were saved.
      'dragon-duel': 3,
      // No collection of its own: its stars.
      potions: 2,
      bakery: 0,
    });
  });
});
