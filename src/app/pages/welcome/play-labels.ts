import type { Chapter } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

/** What a child does in a game, by its level format: "Feed the crocodile", not "Play". */
const playLabels: Readonly<Record<string, MessageKey>> = {
  'fairy-defense': 'fairyPlay',
  crocodile: 'crocodilePlay',
  'number-wall': 'numberWallPlay',
  'unicorn-race': 'racePlay',
  'treasure-lock': 'lockPlay',
  potions: 'potionPlay',
  bakery: 'bakeryPlay',
  drums: 'drumsPlay',
  'star-catcher': 'starCatcherPlay',
  fireworks: 'fireworksPlay',
  gondola: 'gondolaPlay',
  meadow: 'meadowPlay',
  picnic: 'picnicPlay',
  'glass-workshop': 'glassPlay',
  scales: 'scalesPlay',
  market: 'marketPlay',
  clock: 'clockPlay',
  'dragon-duel': 'duelPlay',
  'gem-mine': 'minePlay',
  garden: 'gardenPlay',
  bridge: 'bridgePlay',
  'pattern-weaver': 'weaverPlay',
  'wishing-fair': 'fairPlay',
  'dragon-meadows': 'pasturePlay',
  suitcase: 'suitcasePlay',
  theatre: 'theatrePlay',
  post: 'postPlay',
  express: 'expressPlay',
  'penguin-ferry': 'ferryPlay',
  'flying-carpets': 'carpetPlay',
  'deep-dive': 'divePlay',
  'turtle-land': 'turtlePlay',
  'caterpillar-jam': 'jamPlay',
  'washing-day': 'washPlay',
  'who-is-awake': 'awakePlay',
  'runaway-planets': 'planetsPlay',
  'around-the-world': 'globePlay',
  'sleepy-robots': 'robotsPlay',
  'meerkat-dig': 'digPlay',
  'snow-dogs': 'snowPlay',
  'nut-machine': 'nutsPlay',
  'butterfly-ball': 'ballPlay',
  'picky-monsters': 'pickyPlay',
  'popup-book': 'popupPlay',
  'xray-clinic': 'xrayPlay',
  'wild-places': 'wildPlay',
  'dark-dollhouse': 'voltPlay',
  'time-museum': 'museumPlay',
  'ghost-hotel': 'hotelPlay',
  'wet-paint': 'paintPlay',
  'sunbeam-palace': 'rayPlay',
  'music-box': 'cogPlay',
  bathtub: 'tubPlay',
  lake: 'lakePlay',
  calendar: 'calPlay',
};
/** Games that share a level format with another game get their verb by chapter. */
const chapterPlayLabels: Readonly<Record<string, MessageKey>> = {
  'zahlenreise-2': 'zahlenreisePlay',
};

export function playLabel(chapter: Chapter): MessageKey {
  return chapterPlayLabels[chapter.id] ?? playLabels[chapter.levels[0]?.format ?? ''] ?? 'play';
}
