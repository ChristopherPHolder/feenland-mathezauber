/**
 * The dragon hatchery: one egg at a time, warmed by new level stars. Once every
 * dragon has hatched, points help one dragon at a time evolve into its next form instead, and once
 * every dragon is in its final form they fill treasure chests (see `treasures.ts`). From the
 * complete book on, a child can also mix two dragons into a new egg, whenever they like.
 * Pure state and rules live here so the store, the page and the tests share them.
 */
import {
  CHEST_POINTS,
  chestsEarned,
  dress,
  nextTreasure,
  Outfit,
  POINT_CHESTS,
  Treasure,
  treasureById,
  TreasureId,
} from './treasures';

export type DragonElement = 'fire' | 'water' | 'leaf' | 'star' | 'cloud' | 'rainbow';

export interface Dragon {
  /** Stable id: part of the save, never rename. */
  readonly id: string;
  readonly element: DragonElement;
  /** Starlight dragons wake once all six everyday dragons are found. */
  readonly starlight: boolean;
  readonly body: string;
  readonly belly: string;
  readonly wing: string;
  readonly accent: string;
  /** The egg shell and its spots hint at the dragon inside. */
  readonly shell: string;
  readonly spots: string;
  /** The two parents of a mixed dragon; the twelve in the book have none. */
  readonly mix?: DragonMix;
}

/** Who a mixed dragon takes after. */
export interface DragonMix {
  /** Its body, face and colour. */
  readonly body: Dragon;
  /** Its wings, tail, crest and mane. */
  readonly wings: Dragon;
}

const day: readonly Dragon[] = [
  {
    id: 'ember',
    element: 'fire',
    starlight: false,
    body: '#f2703f',
    belly: '#ffd9a0',
    wing: '#ffb15e',
    accent: '#ffd43f',
    shell: '#ffe2c6',
    spots: '#f2703f',
  },
  {
    id: 'splash',
    element: 'water',
    starlight: false,
    body: '#3da5df',
    belly: '#cdf1ff',
    wing: '#86d3f6',
    accent: '#1d6fb3',
    shell: '#d9f2ff',
    spots: '#3da5df',
  },
  {
    id: 'fern',
    element: 'leaf',
    starlight: false,
    body: '#5bb860',
    belly: '#e6f7c8',
    wing: '#a3da72',
    accent: '#2f7d3a',
    shell: '#e4f6d6',
    spots: '#5bb860',
  },
  {
    id: 'twinkle',
    element: 'star',
    starlight: false,
    body: '#9068d8',
    belly: '#f2e6ff',
    wing: '#c8adf6',
    accent: '#ffd43f',
    shell: '#eee3ff',
    spots: '#ffc93c',
  },
  {
    id: 'puff',
    element: 'cloud',
    starlight: false,
    body: '#8fb4de',
    belly: '#fffefc',
    wing: '#fffefc',
    accent: '#d6e6f8',
    shell: '#f4f8fd',
    spots: '#a9c6e8',
  },
  {
    id: 'prism',
    element: 'rainbow',
    starlight: false,
    body: '#ff8cbf',
    belly: '#fff0f7',
    wing: '#ffc4dd',
    accent: '#7a51b0',
    shell: '#ffe8f2',
    spots: '#ff8cbf',
  },
];

/** Night-sky versions of the six, sprinkled with stars. */
const starlight: readonly Dragon[] = [
  { base: 'ember', body: '#b2362f', belly: '#ffc27a', wing: '#f07d4a', shell: '#4a2a55' },
  { base: 'splash', body: '#1f4f9e', belly: '#9fe3ff', wing: '#4b8fd8', shell: '#1d2f66' },
  { base: 'fern', body: '#226b4a', belly: '#c8f0a6', wing: '#4fae6c', shell: '#1d4a45' },
  { base: 'twinkle', body: '#4a2f8f', belly: '#e0cdff', wing: '#8c6ad8', shell: '#2b2160' },
  { base: 'puff', body: '#4f6690', belly: '#e9f1ff', wing: '#c9d8f2', shell: '#2c3a62' },
  { base: 'prism', body: '#b3367a', belly: '#ffd6ea', wing: '#ef7fb4', shell: '#4c2050' },
].map(({ base, ...palette }) => {
  const dragon = day.find((d) => d.id === base)!;
  return {
    ...dragon,
    ...palette,
    id: `${base}-starlight`,
    starlight: true,
    accent: '#ffe27a',
    spots: '#ffe27a',
  };
});

export const DRAGONS: readonly Dragon[] = [...day, ...starlight];
export const DAY_DRAGONS = day;
export const STARLIGHT_DRAGONS = starlight;

const MIX = 'mix:';
/** Every dragon can be mixed with the ten that are not of its own kind. */
export const TOTAL_MIXES = DRAGONS.length * (DRAGONS.length - 2);

/** Two dragons of the same kind (one everyday, one starlight) make no new one. */
export function canMix(body: Dragon, wings: Dragon): boolean {
  return !body.mix && !wings.mix && body.element !== wings.element;
}

/** Stable id of a mixed dragon: part of the save. */
export function mixId(body: Dragon, wings: Dragon): string {
  return `${MIX}${body.id}+${wings.id}`;
}

/** The dragon two others make: one gives the body and its colour, the other wings and tail. */
export function mixDragon(body: Dragon, wings: Dragon): Dragon {
  return {
    id: mixId(body, wings),
    element: body.element,
    starlight: body.starlight || wings.starlight,
    body: body.body,
    belly: body.belly,
    wing: wings.wing,
    accent: wings.accent,
    shell: body.shell,
    spots: wings.spots,
    mix: { body, wings },
  };
}

function mixedById(id: string): Dragon | undefined {
  const [body, wings, more] = id.slice(MIX.length).split('+').map(dragonById);
  return body && wings && !more && canMix(body, wings) ? mixDragon(body, wings) : undefined;
}

/** A dragon of the book, or a mixed one. */
export function dragonById(id: string | null | undefined): Dragon | undefined {
  return id?.startsWith(MIX) ? mixedById(id) : DRAGONS.find((dragon) => dragon.id === id);
}

export interface Hatchery {
  readonly version: 1;
  /** The dragon waiting inside the current egg. */
  readonly egg: string;
  readonly warmth: number;
  /** Every dragon found, in hatching order, each once. */
  readonly hatched: readonly string[];
  /** How many eggs have hatched, repeats included. */
  readonly hatches: number;
  readonly favorite: string | null;
  /** Lifetime dragon points, including right answers from earlier saves. */
  readonly answers: number;
  /** Each dragon's form, by id, as an index into `STAGES`. Missing means the baby form. */
  readonly stages: Readonly<Record<string, number>>;
  /**
   * Once the book is complete: the dragon that points help evolve, or null when every
   * dragon is in its final form.
   */
  readonly raising: string | null;
  /**
   * Points earned to the dragon being raised since it last evolved, or towards the next treasure
   * chest once every dragon is in its final form.
   */
  readonly growth: number;
  /**
   * Points earned while the egg waited to hatch (or the dragon to evolve), saved for the
   * next egg or form so no point is lost. Missing in saves from before it was kept.
   */
  readonly spare: number;
  /** Treasure chests filled with points, after every dragon reached its final form. */
  readonly chests: number;
  /** The treasures found, in the order their chests were opened. */
  readonly treasures: readonly TreasureId[];
  /** What each dragon wears, by dragon id. */
  readonly outfits: Readonly<Record<string, Outfit>>;
  /** The mixed dragons found, in hatching order. */
  readonly mixes: readonly string[];
  /** The mixed egg in the nest, if the child has made one, and how warm it is. */
  readonly nest: MixedEgg | null;
}

export interface MixedEgg {
  /** The mixed dragon inside. */
  readonly id: string;
  readonly warmth: number;
}

/**
 * The forms every dragon evolves through once the dragon book is complete. Each form has its
 * own body and name; `grand` is the final form.
 */
export const STAGES = ['baby', 'young', 'grand'] as const;
export type DragonStage = (typeof STAGES)[number];
export const GRAND = STAGES.length - 1;

/**
 * Warmth points an egg needs. The first one hatches after about two games so the idea
 * lands quickly; later eggs ask a little more and level off.
 */
export function warmthNeeded(hatches: number): number {
  return [20, 30, 40][hatches] ?? 50;
}

/** Points a mixed egg needs, by how many have hatched: the first ones come quickly too. */
export function mixNeeded(mixes: number): number {
  return warmthNeeded(mixes);
}

export type Random = () => number;

/** The next egg holds a dragon not found yet: everyday ones first, then starlight ones. */
export function nextEgg(hatched: readonly string[], random: Random): string {
  const missingDay = day.filter((dragon) => !hatched.includes(dragon.id));
  const pool = missingDay.length
    ? missingDay
    : starlight.filter((dragon) => !hatched.includes(dragon.id));
  const choices = pool.length ? pool : DRAGONS;
  return choices[Math.min(choices.length - 1, Math.floor(random() * choices.length))].id;
}

export function freshHatchery(random: Random): Hatchery {
  return {
    version: 1,
    egg: nextEgg([], random),
    warmth: 0,
    hatched: [],
    hatches: 0,
    favorite: null,
    answers: 0,
    stages: {},
    raising: null,
    growth: 0,
    spare: 0,
    chests: 0,
    treasures: [],
    outfits: {},
    mixes: [],
    nest: null,
  };
}

/** A dragon the child has, from the book or mixed. */
export function hasDragon(state: Hatchery, id: string): boolean {
  return state.hatched.includes(id) || state.mixes.includes(id);
}

/** Every dragon, starlight ones included, has hatched: from now on dragons evolve instead. */
export function bookComplete(state: Hatchery): boolean {
  return DRAGONS.every((dragon) => state.hatched.includes(dragon.id));
}

export function stageOf(state: Hatchery, id: string): number {
  return state.stages[id] ?? 0;
}

/**
 * Points a dragon needs to evolve out of a form. A dragon in its final form needs nothing more.
 */
export function growthNeeded(stage: number): number {
  return [30, 50][stage] ?? 0;
}

/**
 * The points the dragon being raised needs to evolve. Once every dragon is in its final form, the
 * points a treasure chest needs; 0 when every chest is filled too.
 */
export function growthTarget(state: Hatchery): number {
  if (state.raising) return growthNeeded(stageOf(state, state.raising));
  return bookComplete(state) && state.chests < POINT_CHESTS ? CHEST_POINTS : 0;
}

/**
 * Who evolves next: the preferred dragon while it can still evolve, otherwise the least evolved
 * one, first in book order. Null once every dragon is in its final form.
 */
export function nextToRaise(state: Hatchery, prefer?: string | null): string | null {
  const growable = DRAGONS.filter(
    (dragon) => state.hatched.includes(dragon.id) && stageOf(state, dragon.id) < GRAND,
  );
  if (prefer && growable.some((dragon) => dragon.id === prefer)) return prefer;
  if (!growable.length) return null;
  const youngest = Math.min(...growable.map((dragon) => stageOf(state, dragon.id)));
  return growable.find((dragon) => stageOf(state, dragon.id) === youngest)!.id;
}

/** The egg is warm enough to hatch. Once the book is complete there are no more eggs. */
export function isReady(state: Hatchery): boolean {
  return !bookComplete(state) && state.warmth >= warmthNeeded(state.hatches);
}

/** The dragon being raised has had enough points to evolve. */
export function canEvolve(state: Hatchery): boolean {
  return !!state.raising && bookComplete(state) && state.growth >= growthTarget(state);
}

/** The mixed egg is warm enough to hatch. */
export function mixReady(state: Hatchery): boolean {
  return !!state.nest && state.nest.warmth >= mixNeeded(state.mixes.length);
}

/**
 * Apply dragon points and keep any overflow for later eggs and forms. A mixed egg in the nest
 * takes them first; what it does not need goes on to the dragon being raised or the chests.
 */
export function warm(state: Hatchery, amount = 1): Hatchery {
  const step = Math.max(0, Math.floor(amount));
  const answers = state.answers + step;
  const { nest } = state;
  const taken = nest ? Math.min(step, mixNeeded(state.mixes.length) - nest.warmth) : 0;
  const warmed = nest && { ...nest, warmth: nest.warmth + taken };
  return distributeWarmth({ ...state, answers, nest: warmed }, state.spare + step - taken);
}

/** Lays the egg two dragons make in the nest: one at a time, and never the same mix twice. */
export function layMix(state: Hatchery, bodyId: string, wingsId: string): Hatchery {
  const body = dragonById(bodyId);
  const wings = dragonById(wingsId);
  if (!bookComplete(state) || state.nest || !body || !wings || !canMix(body, wings)) return state;
  const id = mixId(body, wings);
  return state.mixes.includes(id) ? state : { ...state, nest: { id, warmth: 0 } };
}

/** Hatches the mixed egg. The nest is free for the next one. */
export function hatchMix(state: Hatchery): HatchResult | undefined {
  const dragon = dragonById(state.nest?.id);
  if (!dragon || !mixReady(state)) return undefined;
  return {
    dragon,
    isNew: true,
    state: { ...state, mixes: [...state.mixes, dragon.id], nest: null },
  };
}

/** Keep unused points available even when several eggs or forms are ready in one visit. */
function distributeWarmth(state: Hatchery, available: number): Hatchery {
  const growing = bookComplete(state);
  if (growing && !state.raising) return fillChests(state, available);
  const needed = growing ? growthTarget(state) : warmthNeeded(state.hatches);
  const points = (growing ? state.growth : state.warmth) + available;
  const filled = Math.min(needed, points);
  const spare = needed ? points - filled : 0;
  return growing ? { ...state, growth: filled, spare } : { ...state, warmth: filled, spare };
}

/**
 * Every dragon is in its final form: points fill one chest after another. A full chest waits to be
 * opened while the next one fills, so no point is lost.
 */
function fillChests(state: Hatchery, available: number): Hatchery {
  const points = state.growth + available;
  const filled = Math.min(POINT_CHESTS - state.chests, Math.floor(points / CHEST_POINTS));
  const chests = state.chests + filled;
  const growth = chests < POINT_CHESTS ? points - filled * CHEST_POINTS : 0;
  return { ...state, chests, growth, spare: 0 };
}

export interface HatchResult {
  readonly state: Hatchery;
  readonly dragon: Dragon;
  /** False when this dragon had hatched before. */
  readonly isNew: boolean;
}

export function hatch(state: Hatchery, random: Random): HatchResult | undefined {
  const dragon = dragonById(state.egg);
  if (!dragon || !isReady(state)) return undefined;
  const isNew = !state.hatched.includes(dragon.id);
  const hatched = isNew ? [...state.hatched, dragon.id] : state.hatched;
  const next: Hatchery = {
    ...state,
    hatched,
    hatches: state.hatches + 1,
    warmth: 0,
    favorite: state.favorite ?? dragon.id,
    egg: nextEgg(hatched, random),
    spare: 0,
  };
  // Points saved while the egg waited warm the next egg, or the first dragon to evolve.
  if (!bookComplete(next))
    return {
      dragon,
      isNew,
      state: distributeWarmth(next, state.spare),
    };
  // The last egg completes the book: the favourite is the first dragon to evolve.
  const raising: Hatchery = { ...next, raising: nextToRaise(next, next.favorite), growth: 0 };
  return {
    dragon,
    isNew,
    state: distributeWarmth(raising, state.spare),
  };
}

export interface EvolveResult {
  readonly state: Hatchery;
  readonly dragon: Dragon;
  /** The form the dragon has just evolved into. */
  readonly stage: number;
}

/**
 * The dragon being raised evolves into its next form; one that reaches its final form hands
 * over to the next dragon.
 */
export function evolve(state: Hatchery): EvolveResult | undefined {
  const dragon = dragonById(state.raising);
  if (!dragon || !canEvolve(state)) return undefined;
  const stage = stageOf(state, dragon.id) + 1;
  const grown: Hatchery = {
    ...state,
    stages: { ...state.stages, [dragon.id]: stage },
    growth: 0,
    spare: 0,
  };
  const next: Hatchery = { ...grown, raising: nextToRaise(grown, dragon.id) };
  // Points saved while it waited help the next form along.
  return { dragon, stage, state: distributeWarmth(next, state.spare) };
}

export function chooseFavorite(state: Hatchery, id: string): Hatchery {
  return hasDragon(state, id) ? { ...state, favorite: id } : state;
}

/** Picks the dragon to evolve next. Accumulated points carry over. */
export function chooseRaising(state: Hatchery, id: string): Hatchery {
  if (!bookComplete(state) || !state.hatched.includes(id) || stageOf(state, id) >= GRAND)
    return state;
  return distributeWarmth({ ...state, raising: id }, state.spare);
}

/** Treasure chests waiting to be opened. */
export function chestsWaiting(state: Hatchery): number {
  const grand = state.hatched.filter((id) => stageOf(state, id) >= GRAND).length;
  const earned = chestsEarned(state.hatched.length, grand, state.chests);
  return Math.max(0, earned - state.treasures.length);
}

export interface ChestResult {
  readonly state: Hatchery;
  readonly treasure: Treasure;
}

/** Opens a waiting chest: it always holds a treasure the child has not found yet. */
export function openChest(state: Hatchery, random: Random): ChestResult | undefined {
  const treasure = chestsWaiting(state) ? nextTreasure(state.treasures, random) : undefined;
  if (!treasure) return undefined;
  return { treasure, state: { ...state, treasures: [...state.treasures, treasure.id] } };
}

export function outfitOf(state: Hatchery, id: string): Outfit {
  return state.outfits[id] ?? {};
}

/** Puts a found treasure on a dragon, or takes it off when the dragon already wears it. */
export function wear(state: Hatchery, id: string, treasure: TreasureId): Hatchery {
  if (!hasDragon(state, id) || !state.treasures.includes(treasure)) return state;
  return {
    ...state,
    outfits: { ...state.outfits, [id]: dress(outfitOf(state, id), treasure) },
  };
}

/** Starlight dragons appear in the book once every everyday dragon is found. */
export function starlightAwake(state: Hatchery): boolean {
  return day.every((dragon) => state.hatched.includes(dragon.id));
}

/** The points that hatch every egg and bring every dragon to its final form. */
const ALL_GRAND_POINTS =
  DRAGONS.reduce((sum, _, index) => sum + warmthNeeded(index), 0) +
  DRAGONS.length * (growthNeeded(0) + growthNeeded(1));

const count = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;

/** Restores a save, dropping anything unknown, so a damaged save never breaks a game. */
export function parseHatchery(value: unknown, random: Random): Hatchery {
  if (!value || typeof value !== 'object') return freshHatchery(random);
  const raw = value as Record<string, unknown>;
  if (raw['version'] !== 1) return freshHatchery(random);
  const hatched = Array.isArray(raw['hatched'])
    ? [
        ...new Set(
          raw['hatched'].filter((id): id is string => typeof id === 'string' && !!dragonById(id)),
        ),
      ]
    : [];
  const hatches = Math.max(count(raw['hatches']), hatched.length);
  const egg =
    typeof raw['egg'] === 'string' && dragonById(raw['egg'])
      ? raw['egg']
      : nextEgg(hatched, random);
  const mixes = parseMixes(raw['mixes'], hatched);
  const favorite =
    typeof raw['favorite'] === 'string' && [...hatched, ...mixes].includes(raw['favorite'])
      ? raw['favorite']
      : (hatched[0] ?? null);
  const stages: Record<string, number> = {};
  const savedStages = raw['stages'];
  if (savedStages && typeof savedStages === 'object')
    for (const [id, stage] of Object.entries(savedStages))
      if (hatched.includes(id) && count(stage)) stages[id] = Math.min(GRAND, count(stage));
  const warmth = Math.min(count(raw['warmth']), warmthNeeded(hatches));
  const treasures = Array.isArray(raw['treasures'])
    ? [
        ...new Set(
          raw['treasures'].filter(
            (id): id is TreasureId => typeof id === 'string' && !!treasureById(id),
          ),
        ),
      ]
    : [];
  const base: Hatchery = {
    version: 1,
    egg,
    warmth,
    hatched,
    hatches,
    favorite,
    answers: count(raw['answers']),
    stages,
    raising: null,
    growth: 0,
    spare: 0,
    chests: Math.min(POINT_CHESTS, count(raw['chests'])),
    treasures,
    outfits: parseOutfits(raw['outfits'], [...hatched, ...mixes], treasures),
    mixes,
    nest: parseNest(raw['nest'], hatched, mixes),
  };
  const spare = count(raw['spare']);
  if (!bookComplete(base)) return { ...base, spare };
  const saved = typeof raw['raising'] === 'string' ? raw['raising'] : null;
  const raising = nextToRaise(base, saved ?? favorite);
  if (!raising) {
    // A save from before there were treasures: the points earned after the last form count too.
    const missed = 'chests' in raw ? 0 : Math.max(0, base.answers - ALL_GRAND_POINTS);
    return fillChests(base, 'chests' in raw ? count(raw['growth']) : missed);
  }
  // A save from before dragons could evolve passes its egg's warmth on to the first dragon.
  const growth = 'growth' in raw ? count(raw['growth']) : warmth;
  const grown = { ...base, raising };
  const target = growthTarget(grown);
  // Old warmth beyond what that first form needs is saved for the one after.
  const extra = 'growth' in raw ? spare : Math.max(0, growth - target);
  return { ...grown, growth: Math.min(growth, target), spare: target ? extra : 0 };
}

/** Only real mixes, each once, and only once every dragon of the book has hatched. */
function parseMixes(value: unknown, hatched: readonly string[]): string[] {
  if (!Array.isArray(value) || hatched.length < DRAGONS.length) return [];
  return [
    ...new Set(value.filter((id): id is string => typeof id === 'string' && !!dragonById(id)?.mix)),
  ];
}

function parseNest(
  value: unknown,
  hatched: readonly string[],
  mixes: readonly string[],
): MixedEgg | null {
  if (!value || typeof value !== 'object') return null;
  const { id, warmth } = value as Record<string, unknown>;
  const [egg] = parseMixes([id], hatched);
  if (!egg || mixes.includes(egg)) return null;
  return { id: egg, warmth: Math.min(count(warmth), mixNeeded(mixes.length)) };
}

/** Only treasures the child has found, each in its own slot. */
function parseOutfits(
  value: unknown,
  dragons: readonly string[],
  treasures: readonly TreasureId[],
): Record<string, Outfit> {
  const outfits: Record<string, Outfit> = {};
  if (!value || typeof value !== 'object') return outfits;
  for (const [id, saved] of Object.entries(value)) {
    if (!dragons.includes(id) || !saved || typeof saved !== 'object') continue;
    const worn = Object.values(saved).filter(
      (item): item is TreasureId => typeof item === 'string' && treasures.includes(item as never),
    );
    const outfit = worn.reduce<Outfit>(
      (all, item) => ({ ...all, [treasureById(item)!.slot]: item }),
      {},
    );
    if (worn.length) outfits[id] = outfit;
  }
  return outfits;
}
