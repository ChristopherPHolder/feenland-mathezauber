import type { SheetKind } from './worksheets';

/** The languages of the guides, the one we expect the most from first (docs/guides.md). */
export const GUIDE_LOCALES = ['de', 'en', 'fr', 'es'] as const;
export type GuideLocale = (typeof GUIDE_LOCALES)[number];

export interface GuidePage {
  /** `home` lists everything, a `topic` belongs to a game, an `article` says why we build it so. */
  readonly kind: 'home' | 'topic' | 'article' | 'about';
  /** The level the page's button opens. */
  readonly play: string;
  /** The game's picture in `guides/images`, one per language. */
  readonly picture: string;
  readonly sheet?: SheetKind;
  /** The sheet's level that is drawn into the page. */
  readonly sheetLevel?: number;
}

/**
 * Every guide, by the name of its file in `content/<language>/`. A language may leave one out:
 * the page then simply has no version there.
 */
export const GUIDE_PAGES = {
  home: { kind: 'home', play: '/games', picture: 'home' },
  'number-walls': {
    kind: 'topic',
    play: '/adventure/number-wall',
    picture: 'walls',
    sheet: 'walls',
    sheetLevel: 1,
  },
  'make-ten': {
    kind: 'topic',
    play: '/adventure/practice-30-13',
    picture: 'castle',
    sheet: 'bonds',
  },
  'crossing-ten': {
    kind: 'topic',
    play: '/adventure/gondola-1',
    picture: 'gondola',
    sheet: 'crossing',
  },
  'times-tables': {
    kind: 'topic',
    play: '/adventure/bakery-1',
    picture: 'bakery',
    sheet: 'tables',
    sheetLevel: 3,
  },
  'greater-less': {
    kind: 'topic',
    play: '/adventure/crocodile-1',
    picture: 'crocodile',
    sheet: 'compare',
    sheetLevel: 1,
  },
  'telling-time': { kind: 'topic', play: '/adventure/clock-1', picture: 'clock', sheet: 'clock' },
  remainders: { kind: 'topic', play: '/adventure/ferry-1', picture: 'ferry', sheet: 'remainder' },
  'hundred-chart': {
    kind: 'topic',
    play: '/adventure/garden-1',
    picture: 'garden',
    sheet: 'hundred',
  },
  subitizing: {
    kind: 'topic',
    play: '/adventure/fireworks-1',
    picture: 'fireworks',
    sheet: 'dots',
  },
  money: { kind: 'topic', play: '/adventure/market-1', picture: 'market', sheet: 'money' },
  'area-perimeter': {
    kind: 'topic',
    play: '/adventure/pasture-1',
    picture: 'pasture',
    sheet: 'area',
  },
  rounding: {
    kind: 'topic',
    play: '/adventure/dive-1',
    picture: 'dive',
    sheet: 'rounding',
    sheetLevel: 1,
  },
  zahlenreise: { kind: 'topic', play: '/book', picture: 'book' },
  'practice-time': { kind: 'article', play: '/today', picture: 'home' },
  'timers-and-pressure': { kind: 'article', play: '/adventure/crocodile-1', picture: 'race' },
  'why-no-answers': { kind: 'article', play: '/adventure/bakery-1', picture: 'bakery' },
  about: { kind: 'about', play: '/games', picture: 'home' },
} as const satisfies Record<string, GuidePage>;

export type GuideId = keyof typeof GUIDE_PAGES;
export const GUIDE_IDS = Object.keys(GUIDE_PAGES) as GuideId[];
