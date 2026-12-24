import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';
import type { DragonElement } from '../../core/dragons/dragons';
import { COMEBACK_EVERY, drawDue } from '../../core/facts/draw-due';
import { factKey } from '../../core/facts/fact-key';
import {
  duelQuestion,
  DuelQuestion,
  DuelSkill,
  Random,
  reshuffled,
  Tier,
  TOP_TIER,
} from './duel-questions';

/**
 * Dragon Duels: a turn-based battle where every right answer is the dragon's attack. Pure rules
 * only: the page owns time, the scene only draws.
 */
export type SpriteId =
  | 'pebble'
  | 'puddle'
  | 'bramble'
  | 'gusty'
  | 'cinder'
  | 'moth'
  | 'frost'
  | 'grumble';

export interface Sprite {
  readonly id: SpriteId;
  /** The level number, part of the level id; never renumber. */
  readonly stage: number;
  readonly skill: DuelSkill;
  /** A sum of the kind this sprite asks, for the games hub. */
  readonly example: string;
  /** Energy to knock out of it. */
  readonly energy: number;
  /** A dragon of this element hits it harder. */
  readonly weakTo: DragonElement;
  /** Harder sums give the child more time: the charge and the quick window stretch by this. */
  readonly slow: number;
  readonly group: MessageKey;
  /** The step its sums start at; the duel then climbs or eases off from there. */
  readonly tier: Tier;
  /** The boss gets a storm phase at half energy: faster charge, harder sums. */
  readonly boss?: boolean;
}

export const SPRITES: readonly Sprite[] = [
  {
    id: 'pebble',
    stage: 1,
    skill: 'add10',
    example: '3 + 4',
    energy: 46,
    weakTo: 'water',
    slow: 1,
    group: 'duelMeadow',
    tier: 0,
  },
  {
    id: 'puddle',
    stage: 2,
    skill: 'take10',
    example: '9 − 4',
    energy: 44,
    weakTo: 'leaf',
    slow: 1,
    group: 'duelMeadow',
    tier: 0,
  },
  {
    id: 'bramble',
    stage: 3,
    skill: 'plusMinus20',
    example: '15 − 7',
    energy: 42,
    weakTo: 'fire',
    slow: 1.2,
    group: 'duelMeadow',
    tier: 0,
  },
  {
    id: 'gusty',
    stage: 4,
    skill: 'doubles',
    example: '7 + 8',
    energy: 40,
    weakTo: 'star',
    slow: 1.2,
    group: 'duelSky',
    tier: 0,
  },
  {
    id: 'cinder',
    stage: 5,
    skill: 'tens100',
    example: '34 + 20',
    energy: 40,
    weakTo: 'cloud',
    slow: 1.4,
    group: 'duelSky',
    tier: 0,
  },
  {
    id: 'moth',
    stage: 6,
    skill: 'times',
    example: '5 × 4',
    energy: 38,
    weakTo: 'rainbow',
    slow: 1.4,
    group: 'duelSky',
    tier: 0,
  },
  {
    id: 'frost',
    stage: 7,
    skill: 'missing',
    example: '7 + ? = 12',
    energy: 34,
    weakTo: 'fire',
    slow: 1.4,
    group: 'duelNight',
    tier: 1,
  },
  {
    id: 'grumble',
    stage: 8,
    skill: 'mixed',
    example: '6 × 5',
    energy: 50,
    weakTo: 'star',
    slow: 1.4,
    group: 'duelNight',
    tier: 1,
    boss: true,
  },
];
export const TOTAL_DUELS = SPRITES.length;

export const duelLevels: readonly Level[] = SPRITES.map((sprite) => ({
  id: `dragon-duel-${sprite.stage}`,
  example: sprite.example,
  title: `duel${sprite.stage}` as MessageKey,
  description: `duel${sprite.stage}Help` as MessageKey,
  skills: ['dragon-duel', sprite.skill],
  format: 'dragon-duel',
  group: sprite.group,
}));

export function duelSprite(id: string | null | undefined): Sprite | undefined {
  const match = /^dragon-duel-([1-8])$/.exec(id ?? '');
  return match ? SPRITES.find((sprite) => sprite.stage === Number(match[1])) : undefined;
}

/** How fast the sprite charges its zap. `off` never charges: the child takes all the time. */
export type DuelPace = 'off' | 'relaxed' | 'normal' | 'fast';
export const DUEL_PACES: readonly DuelPace[] = ['off', 'relaxed', 'normal', 'fast'];
/**
 * A new player meets a sprite that fights back; No zaps stays one tap away. Unlike the other
 * games, which start without a timer, this is deliberate: a duel needs stakes, and children
 * found the duels too easy and the charge invisible when they started on No zaps (#435).
 */
export const DEFAULT_PACE: DuelPace = 'relaxed';
const PACE_SECONDS: Readonly<Record<DuelPace, number | null>> = {
  off: null,
  relaxed: 24,
  normal: 15,
  fast: 10,
};
/** In its storm the boss charges this much faster. */
const STORM_PACE = 0.75;

/**
 * A rematch, open once all eight sprites are beaten: the sprite comes back with more energy,
 * starts a step higher, charges faster, and every sprite (not only the boss) storms at half
 * energy.
 */
export const REMATCH_ENERGY = 1.2;
export const REMATCH_PACE = 1;

export function parseDuelPace(value: unknown): DuelPace {
  return DUEL_PACES.find((pace) => pace === value) ?? DEFAULT_PACE;
}

/** Seconds a full charge takes against this sprite, or null when the sprite never charges. */
export function chargeSeconds(
  pace: DuelPace,
  sprite: Sprite,
  storm = false,
  rematch = false,
): number | null {
  const seconds = PACE_SECONDS[pace];
  return seconds === null
    ? null
    : Math.round(seconds * sprite.slow * (storm ? STORM_PACE : 1) * (rematch ? REMATCH_PACE : 1));
}

/** Energy the sprite starts a duel with. */
export function fullEnergy(sprite: Sprite, rematch = false): number {
  return rematch ? Math.round(sprite.energy * REMATCH_ENERGY) : sprite.energy;
}

/** A first-try answer within this many seconds (times the sprite's `slow`) is a critical hit. */
export const QUICK_SECONDS = 6;
export const HEARTS = 3;
/** A wrong answer feeds the sprite's charge by this share, when it charges at all. */
export const WRONG_CHARGE = 0.34;
/** A zap lets the sprite win back this much energy. */
export const ZAP_HEAL = 3;
/** First tries in a row that make the next hit a power hit. */
export const POWER_STREAK = 3;
/** Quick first tries in a row that step the sums up. */
export const CLIMB = 2;
/** Sums asked before a missed one comes back. */
export const COMEBACK_AFTER = 2;
/** Sums remembered so that none comes back too soon. */
const RECENT = 6;

export type DuelPhase = 'fighting' | 'won' | 'napping';

const step = (tier: Tier, by: number): Tier => Math.max(0, Math.min(TOP_TIER, tier + by)) as Tier;

export interface Hit {
  readonly damage: number;
  /** A quick first try. */
  readonly critical: boolean;
  /** The dragon's element is the sprite's weak spot. */
  readonly weakSpot: boolean;
  /** The third first try in a row. */
  readonly power: boolean;
  /** The hit that knocked the sprite out. */
  readonly ko: boolean;
}

/** A missed sum waiting to come back. */
interface Comeback {
  readonly question: DuelQuestion;
  /** Fresh sums still to go before it is asked again. */
  readonly wait: number;
}

export interface Duel {
  readonly sprite: Sprite;
  readonly element: DragonElement;
  /** The sprite is back for a rematch, tougher. */
  readonly rematch: boolean;
  /** Energy the sprite started with. */
  readonly full: number;
  readonly question: DuelQuestion;
  /** Choices already tried and wrong on this sum. */
  readonly struck: readonly number[];
  /** Energy the sprite has left. */
  readonly energy: number;
  readonly hearts: number;
  /** From 0 to 1; at 1 the sprite zaps the dragon. */
  readonly charge: number;
  /** Sums that needed more than one try. */
  readonly mistakes: number;
  readonly answered: number;
  readonly criticals: number;
  readonly phase: DuelPhase;
  /** The step the sums are at now. */
  readonly tier: Tier;
  /** Quick first tries in a row at this step; `CLIMB` of them step up. */
  readonly climb: number;
  /** First tries in a row towards a power hit. */
  readonly streak: number;
  /** Keys of the last sums asked. */
  readonly recent: readonly string[];
  readonly comebacks: readonly Comeback[];
  /** This sum was missed earlier and is back: the play history has already counted it. */
  readonly isBack: boolean;
  /** Tricky facts (by `factKey`) to ask now and then, if this sprite asks such sums at all. */
  readonly tricky: ReadonlySet<string>;
  /** Sums by their first try, each counted once, for the play history. */
  readonly tally: { readonly correct: number; readonly mistakes: number };
  /** The storm from half energy on: the boss's, and every sprite's in a rematch. */
  readonly storm: boolean;
  /** Counters the scene plays an effect for once each. */
  readonly hits: number;
  readonly zaps: number;
  readonly giggles: number;
  /** What the last hit was, for the callout, the damage number and a bigger blast. */
  readonly lastHit: Hit | null;
}

export function startDuel(
  sprite: Sprite,
  element: DragonElement,
  random: Random = Math.random,
  rematch = false,
  tricky: readonly string[] = [],
): Duel {
  const tier = rematch ? step(sprite.tier, 1) : sprite.tier;
  const question = duelQuestion(sprite.skill, tier, random);
  const full = fullEnergy(sprite, rematch);
  return {
    sprite,
    element,
    rematch,
    full,
    question,
    struck: [],
    energy: full,
    hearts: HEARTS,
    charge: 0,
    mistakes: 0,
    answered: 0,
    criticals: 0,
    phase: 'fighting',
    tier,
    climb: 0,
    streak: 0,
    recent: [question.key],
    comebacks: [],
    isBack: false,
    tricky: new Set(tricky.filter((key) => key !== factKey(question.text))),
    tally: { correct: 0, mistakes: 0 },
    storm: false,
    hits: 0,
    zaps: 0,
    giggles: 0,
    lastHit: null,
  };
}

/**
 * Damage for a right answer: 2 on the first try, 1 after a miss; a quick first try is a
 * critical hit (+1), the sprite's weak spot takes +1 and a power hit +1 more.
 */
export function damageFor(
  firstTry: boolean,
  quick: boolean,
  weakSpot: boolean,
  power = false,
): Omit<Hit, 'ko'> {
  const critical = firstTry && quick;
  const powered = firstTry && power;
  return {
    damage: (firstTry ? 2 : 1) + (critical ? 1 : 0) + (weakSpot ? 1 : 0) + (powered ? 1 : 0),
    critical,
    weakSpot,
    power: powered,
  };
}

/**
 * The next sum: a missed one that has waited long enough, now and then one that is tricky from
 * another day or game, else a fresh one at the duel's step that is not among the last few.
 */
function nextQuestion(
  state: Duel,
  random: Random,
): Pick<Duel, 'question' | 'recent' | 'comebacks' | 'isBack' | 'tricky'> {
  const waiting = state.comebacks.map((comeback) => ({ ...comeback, wait: comeback.wait - 1 }));
  const due = waiting.findIndex((comeback) => comeback.wait < 0);
  const fresh = () => duelQuestion(state.sprite.skill, state.tier, random, state.recent);
  const question =
    due >= 0
      ? reshuffled(waiting[due].question, random)
      : ((state.answered % COMEBACK_EVERY ? undefined : drawDue(fresh, state.tricky)) ?? fresh());
  const asked = factKey(question.text);
  return {
    question,
    // Once is enough in a duel; when it is missed, it comes back as a missed sum anyway.
    tricky: state.tricky.has(asked)
      ? new Set([...state.tricky].filter((key) => key !== asked))
      : state.tricky,
    isBack: due >= 0,
    recent: [...state.recent, question.key].slice(-RECENT),
    comebacks: due >= 0 ? waiting.filter((_, index) => index !== due) : waiting,
  };
}

/** The child picks an answer; `seconds` is how long they thought about this sum. */
export function answer(
  state: Duel,
  value: number,
  seconds: number,
  pace: DuelPace,
  random: Random = Math.random,
): Duel {
  if (state.phase !== 'fighting' || state.struck.includes(value)) return state;
  const firstTry = state.struck.length === 0;
  const counts = firstTry && !state.isBack ? 1 : 0;
  if (value !== state.question.answer) {
    // A slip eases the sums off, breaks the streak and brings this sum back later. Without a
    // charge the sprite only giggles; otherwise a wrong pick feeds its charge.
    const charges = chargeSeconds(pace, state.sprite, state.storm, state.rematch) !== null;
    const charge = charges ? Math.min(1, state.charge + WRONG_CHARGE) : 0;
    const missed: Duel = {
      ...state,
      struck: [...state.struck, value],
      mistakes: state.mistakes + (firstTry ? 1 : 0),
      tally: { ...state.tally, mistakes: state.tally.mistakes + counts },
      tier: firstTry ? step(state.tier, -1) : state.tier,
      climb: 0,
      streak: 0,
      comebacks:
        firstTry && !state.comebacks.some((c) => c.question.key === state.question.key)
          ? [...state.comebacks, { question: state.question, wait: COMEBACK_AFTER }]
          : state.comebacks,
      charge,
      giggles: state.giggles + 1,
      lastHit: null,
    };
    return charge >= 1 ? zap(missed) : missed;
  }
  const quick = seconds <= QUICK_SECONDS * state.sprite.slow;
  const streak = firstTry ? state.streak + 1 : 0;
  const power = streak >= POWER_STREAK;
  const hit = damageFor(firstTry, quick, state.sprite.weakTo === state.element, power);
  const energy = Math.max(0, state.energy - hit.damage);
  const won = energy === 0;
  // Two quick first tries in a row step the sums up.
  const climbing = firstTry && quick ? state.climb + 1 : firstTry ? state.climb : 0;
  let tier = climbing >= CLIMB ? step(state.tier, 1) : state.tier;
  const storm = state.storm || ((!!state.sprite.boss || state.rematch) && energy <= state.full / 2);
  // A storm starts with harder sums.
  if (storm && !state.storm) tier = step(tier, 1);
  const moved: Duel = {
    ...state,
    energy,
    answered: state.answered + 1,
    tally: { ...state.tally, correct: state.tally.correct + counts },
    criticals: state.criticals + (hit.critical ? 1 : 0),
    struck: [],
    charge: 0,
    tier,
    climb: climbing >= CLIMB ? 0 : climbing,
    streak: power ? 0 : streak,
    storm,
    hits: state.hits + 1,
    lastHit: { ...hit, ko: won },
    phase: won ? 'won' : 'fighting',
  };
  return won ? moved : { ...moved, ...nextQuestion(moved, random) };
}

/** The sprite charges while the child thinks; faster in a storm and in a rematch. */
export function charge(state: Duel, seconds: number, pace: DuelPace): Duel {
  const full = chargeSeconds(pace, state.sprite, state.storm, state.rematch);
  if (state.phase !== 'fighting' || full === null || seconds <= 0) return state;
  const next = Math.min(1, state.charge + seconds / full);
  return next >= 1 ? zap(state) : { ...state, charge: next };
}

/**
 * A full charge zaps the dragon: one heart gone, the sprite wins back a little energy, the
 * sums ease off and the same sum stays for another try.
 */
export function zap(state: Duel): Duel {
  if (state.phase !== 'fighting') return state;
  const hearts = state.hearts - 1;
  return {
    ...state,
    hearts,
    charge: 0,
    energy: Math.min(state.full, state.energy + ZAP_HEAL),
    tier: step(state.tier, -1),
    climb: 0,
    streak: 0,
    zaps: state.zaps + 1,
    lastHit: null,
    phase: hearts <= 0 ? 'napping' : 'fighting',
  };
}

/** Stars for a won duel: no heart lost and at most one slip earns three. */
export function duelStars(state: Duel): number {
  if (state.phase !== 'won') return 0;
  const lost = HEARTS - state.hearts;
  if (lost === 0 && state.mistakes <= 1) return 3;
  if (lost <= 1 && state.mistakes <= 3) return 2;
  return 1;
}

/** Points a won duel scores: a win, every critical hit and, when the sprite zaps, each heart kept. */
export const POINTS = { win: 100, critical: 10, heart: 25, rematch: 50 } as const;

/**
 * A won duel's points, for the best duel per level on the hub and the intro. Hearts only count
 * when the sprite could zap them; a rematch adds a bonus. A lost duel scores nothing.
 */
export function duelPoints(state: Duel, timed: boolean): number {
  if (state.phase !== 'won') return 0;
  return (
    POINTS.win +
    POINTS.critical * state.criticals +
    (timed ? POINTS.heart * state.hearts : 0) +
    (state.rematch ? POINTS.rematch : 0)
  );
}
