import { type Random, randomInt } from '../../core/random';
import {
  animalsOf,
  beside,
  coveredBy,
  hasWish,
  lay,
  placesOn,
  type Place,
  type Region,
  regionsOf,
  type Shell,
  type Tile,
  type Turn,
  type Wish,
  WISH_PRIZE,
  worthOf,
} from './turtle-land';
import { type Choice, type Mind, playOut, think } from './turtle-mind';
import { OFFER, openShell, seaOf, type TurtleStage } from './turtle-stages';

/** A land being built: the shell, the neighbour's, and the tiles that drift by. */
export interface LandGame {
  readonly shell: Shell;
  readonly rival: Shell | null;
  readonly offer: readonly Tile[];
  /** The tiles still to come, in this order. */
  readonly sea: readonly Tile[];
}

/** Looks at every tile and place, but does not plan: what a good land with these tiles is worth. */
const PAR: Mind = { look: 1, ahead: 0 };
const PAR_GAMES = 4;
/** The shares of that land that bring two stars, and three. */
export const TWO_STARS = 0.62;
export const THREE_STARS = 0.9;
export type Goals = readonly [number, number];

export interface Opening extends LandGame {
  readonly goals: Goals;
}

/**
 * A fresh shell and its sea. Some seas bring many houses and some few, so the goals are measured
 * with the very tiles of this land.
 */
export function openGame(stage: TurtleStage, random: Random = Math.random): Opening {
  const tiles = seaOf(stage, random);
  const shell = openShell(stage);
  let par = 0;
  for (let n = 0; n < PAR_GAMES; n++)
    par += playOut(shell, tiles, OFFER, stage.wishes, PAR, random) / PAR_GAMES;
  return {
    shell,
    rival: stage.rival ? openShell(stage) : null,
    offer: tiles.slice(0, OFFER),
    sea: tiles.slice(OFFER),
    goals: [Math.max(2, Math.round(par * TWO_STARS)), Math.max(3, Math.round(par * THREE_STARS))],
  };
}

/** One tile leaves the row, and the next one drifts in where it was. */
function without({ offer, sea }: LandGame, index: number): Pick<LandGame, 'offer' | 'sea'> {
  return {
    offer: offer.map((tile, n) => (n === index ? (sea[0] ?? tile) : tile)),
    sea: sea.slice(1),
  };
}
export const take = <G extends LandGame>(game: G, { tile, place }: Choice): G => ({
  ...game,
  ...without(game, tile),
  shell: lay(game.shell, game.offer[tile]!, place),
});
/** The neighbour takes one from the same row; null when nothing fits on its shell any more. */
export function rivalTakes(
  game: LandGame,
  stage: Pick<TurtleStage, 'rival' | 'wishes'>,
  random: Random = Math.random,
): (Choice & { readonly game: LandGame }) | null {
  if (!game.rival || !stage.rival) return null;
  const choice = think(game.rival, game.offer, stage.wishes, stage.rival, random);
  if (!choice) return null;
  const rival = lay(game.rival, game.offer[choice.tile]!, choice.place);
  return { ...choice, game: { ...game, ...without(game, choice.tile), rival } };
}
/** The gull is quicker than the child: it carries one of the tiles away, but never out of the
    child's hand. */
export function gullTakes<G extends LandGame>(
  game: G,
  held: number | null,
  random: Random = Math.random,
): { readonly game: G; readonly index: number } {
  const loose = game.offer.map((_, index) => index).filter((index) => index !== held);
  const index = loose[randomInt(random, 0, loose.length - 1)]!;
  return { index, game: { ...game, ...without(game, index) } };
}

// ---- Holding a tile over the shell -------------------------------------------------------------

/** Whether a tile still fits somewhere. */
export const isOpen = (shell: Shell): boolean => placesOn(shell).length > 0;

/**
 * Where a tile hovers when the child points at a spot: turned as it was if that fits, else turned
 * until it does. Null where no tile fits at all.
 */
export function hoverAt(shell: Shell, at: number, turn: Turn): Place | null {
  for (let more = 0; more < 4; more++) {
    const place: Place = { at, turn: ((turn + more) % 4) as Turn };
    if (coveredBy(shell, place)) return place;
  }
  return null;
}
/** The fields a hovering tile would join: of the same landscape, and right beside it. */
export function joinsOf(shell: Shell, tile: Tile, place: Place): readonly number[] {
  const covered = coveredBy(shell, place);
  if (!covered) return [];
  const laid = lay(shell, tile, place);
  return regionsOf(laid)
    .filter(({ fields }) => covered.some((spot) => fields.includes(spot)))
    .flatMap(({ fields }) => fields)
    .filter((spot) => !covered.includes(spot));
}
/**
 * Where an arrow key takes the hovering tile: the next spot that way where it fits. When there is
 * none in this row or column, the nearest one beside them, so no free corner is out of reach.
 */
export function stepFrom(shell: Shell, { at, turn }: Place, way: Turn): number | null {
  const { cols, rows, spots } = shell;
  let best: number | null = null;
  let least = Infinity;
  for (let spot = 0; spot < spots.length; spot++) {
    const right = (spot % cols) - (at % cols);
    const down = Math.floor(spot / cols) - Math.floor(at / cols);
    const along = [right, down, -right, -down][way]!;
    const aside = Math.abs(way % 2 ? right : down);
    // Straight on always comes first, however far it is.
    const cost = aside * cols * rows + along;
    if (along <= 0 || cost >= least || !hoverAt(shell, spot, turn)) continue;
    best = spot;
    least = cost;
  }
  return best;
}
/**
 * Turns the tile where it hovers: round its first half, and where that has only one way to lie,
 * end to end. So the button always does something.
 */
export function turned(shell: Shell, place: Place): Place {
  for (let more = 1; more < 4; more++) {
    const next: Place = { at: place.at, turn: ((place.turn + more) % 4) as Turn };
    if (coveredBy(shell, next)) return next;
  }
  const at = beside(shell, place.at, place.turn);
  return at === null ? place : { at, turn: ((place.turn + 2) % 4) as Turn };
}
/** Where a tile hovers first: near the middle or where the last one lay, and never the best spot
    on purpose. */
export function firstHover(shell: Shell, near: number | null): Place | null {
  const { cols, rows } = shell;
  const from = near ?? Math.floor(rows / 2) * cols + Math.floor(cols / 2);
  const away = (at: number) =>
    Math.abs((at % cols) - (from % cols)) +
    Math.abs(Math.floor(at / cols) - Math.floor(from / cols));
  return [...placesOn(shell)].sort((a, b) => away(a.at) - away(b.at) || a.turn - b.turn)[0] ?? null;
}

// ---- The harvest ---------------------------------------------------------------------------------

/** One sum of the harvest. */
export type Ask =
  /** How many animals live in this landscape? */
  | { readonly kind: 'region'; readonly region: Region; readonly answer: number }
  /** How many are there on the whole shell? */
  | { readonly kind: 'total'; readonly parts: readonly number[]; readonly answer: number };

/** More numbers than this nobody adds up in the head: then the turtle does. */
const MOST_PARTS = 4;

/** Landscapes where animals live, the small ones first. */
const homes = (shell: Shell): readonly Region[] =>
  regionsOf(shell)
    .filter(({ houses }) => houses > 0)
    .sort((a, b) => animalsOf(a) - animalsOf(b) || a.fields[0]! - b.fields[0]!);

/**
 * The sums at the end of a land: fields × houses for every landscape with two houses or more (with
 * one, the animals are simply its fields), then all of them together.
 */
export function harvestOf(
  shell: Shell,
  { harvest, wishes }: Pick<TurtleStage, 'harvest' | 'wishes'>,
): readonly Ask[] {
  const regions = homes(shell);
  const asks: Ask[] =
    harvest === 'add'
      ? []
      : regions
          .filter(({ houses }) => houses > 1)
          .map((region) => ({ kind: 'region', region, answer: animalsOf(region) }));
  // A land where every landscape has one house still has something to work out.
  if (harvest !== 'add' && !asks.length && regions.length) {
    const region = regions.at(-1)!;
    asks.push({ kind: 'region', region, answer: animalsOf(region) });
  }
  const parts = [
    ...regions.map(animalsOf),
    ...wishes.filter((wish: Wish) => hasWish(shell, wish)).map(() => WISH_PRIZE),
  ];
  if (parts.length > 1 && parts.length <= MOST_PARTS)
    asks.push({ kind: 'total', parts, answer: worthOf(shell, wishes) });
  return asks;
}

/** What a wrong number says about how it came about. */
export type Help = 'plus' | 'oneHouse' | 'rainbow' | 'count' | 'near' | 'addUp';
export function helpFor(ask: Ask, value: number, shell: Shell): Help {
  if (ask.kind === 'total') return Math.abs(value - ask.answer) === 10 ? 'near' : 'addUp';
  const { fields, houses } = ask.region;
  if (value === fields.length + houses) return 'plus';
  if (value === fields.length && houses > 1) return 'oneHouse';
  const rainbows = fields.filter((at) => shell.spots[at] === 'rainbow').length;
  if (rainbows && value === (fields.length - rainbows) * houses) return 'rainbow';
  // One field or one house too many or too few.
  return Math.abs(value - ask.answer) === houses || Math.abs(value - ask.answer) === fields.length
    ? 'count'
    : 'near';
}

// ---- Stars and points --------------------------------------------------------------------------------

/** Alone the goals count; beside a neighbour the bigger land does. */
export function starsFor(worth: number, goals: Goals, rival: number | null): number {
  if (rival !== null) return worth >= rival ? 3 : worth >= rival * 0.7 ? 2 : 1;
  return worth >= goals[1] ? 3 : worth >= goals[0] ? 2 : 1;
}
/** Points: for every animal, for a sum that is right first time, and for beating the gull. */
export const ANIMAL_POINTS = 10;
export const SUM_POINTS = 15;
export const GULL_POINTS = 5;

/** With a clock: how many seconds until the gull comes. */
export const TURTLE_PACES = [
  { id: 'off', label: 'paceOff', seconds: 0 },
  { id: 'relaxed', label: 'paceRelaxed', seconds: 40 },
  { id: 'normal', label: 'paceNormal', seconds: 24 },
  { id: 'fast', label: 'paceFast', seconds: 14 },
] as const;
export type TurtlePace = (typeof TURTLE_PACES)[number]['id'];
export const gullSeconds = (pace: TurtlePace): number =>
  TURTLE_PACES.find(({ id }) => id === pace)!.seconds;
export const parseTurtlePace = (value: unknown): TurtlePace =>
  TURTLE_PACES.find(({ id }) => id === value)?.id ?? 'off';
