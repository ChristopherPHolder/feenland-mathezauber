import { type Random, shuffle } from '../../core/random';
import {
  type Claim,
  type ClaimRel,
  claimsOf,
  FLOOR_PIECES,
  type FloorPiece,
  hasRel,
  isRel,
  type Rel,
  RELS,
  type Room,
  type Spot,
  spotsFor,
  spotsOf,
} from './hotel-room';
import {
  COLORS,
  type Color,
  isPainted,
  keyOf,
  type Kind,
  KINDS,
  PAINTED,
  type PaintedKind,
  SIZED,
  SIZES,
  type Thing,
  type ThingKey,
} from './hotel-things';
import { type Letter, type Say, wantsOf, type Where } from './hotel-wishes';

/**
 * Writes the letters. A plan says what kind of lines there are; everything else is chosen here, and
 * always so that the letter can mean only one thing: what is named without a colour is the only one
 * of its kind, no two lines are about the same thing, and nothing is wanted in a place that has to
 * stay empty.
 */
export type LineKind =
  /** The only one of its kind; one of two colours; one of two sizes. */
  | 'plain'
  | 'color'
  | 'size'
  /** In the same place as something that is in the room, or as something of another line. */
  | 'there'
  | 'sameAs'
  | Exclude<Say['t'], 'put' | 'same' | 'once' | 'ps'>;
export interface LetterPlan {
  readonly lines: readonly LineKind[];
  /** The little words that may come up. */
  readonly rels: readonly ClaimRel[];
  /** So many more things are on the trolley that nobody asks for. */
  readonly more?: number;
  /** The room is set up already, with so many mistakes in it. */
  readonly muddled?: number;
  /** So many things lie in the room from the start that no line is about. */
  readonly lying?: number;
  /** A sofa stands in the room. */
  readonly sofa?: boolean;
  /** The last line takes a wish back: another place, nothing at all, or the other one of the two. */
  readonly ps?: 'place' | 'none' | 'other';
  /** The lines come in this order; otherwise they are mixed. */
  readonly ordered?: boolean;
}
export const PLACES: readonly ClaimRel[] = ['on', 'under', 'in'];
export const SIDES: readonly ClaimRel[] = ['beside', 'between'];
export const EVERYWHERE: readonly ClaimRel[] = [...PLACES, ...SIDES];
export const SOFA: readonly ClaimRel[] = ['behind', 'before'];

/** Somebody might ask for these without naming them. */
const NEEDED: readonly Kind[] = KINDS.filter((kind) => kind !== 'spider');
const MINDED: readonly Kind[] = ['spider', 'clock', 'flower', 'guitar', 'cake'];
/** Never both in one room: a riddle about the one could mean the other. */
const ALIKE: readonly (readonly [Kind, Kind])[] = [
  ['lamp', 'candle'],
  ['apple', 'cake'],
  ['cushion', 'teddy'],
  ['umbrella', 'hat'],
];
/** These have a colour of their own: nobody could say whether "everything red" means the apple too. */
const OWN_COLOR: readonly Kind[] = KINDS.filter((kind) => !isPainted(kind));

export function writeLetter(plan: LetterPlan, guest: number, random: Random): Letter {
  for (let n = 0; n < 60; n++) {
    const letter = attempt(plan, guest, random);
    if (letter) return letter;
  }
  throw new Error(`No letter for ${plan.lines.join(', ')}`);
}

function attempt(plan: LetterPlan, guest: number, random: Random): Letter | null {
  const pick = <T>(all: readonly T[]): T | undefined => all[Math.floor(random() * all.length)];
  const { lines, rels } = plan;
  const little = lines.includes('notThere') || lines.includes('empty');
  const room = furnish(random, little, plan.sofa);
  const things: Thing[] = [];
  const start: Record<ThingKey, Spot | null> = {};
  const taken = new Set<string>();
  const kinds = new Set<Kind>();
  const allColor = lines.includes('allColor') ? pick(COLORS)! : null;

  const add = (thing: Thing, spot: Spot | null = null): Thing => {
    things.push(thing);
    start[keyOf(thing)] = spot;
    kinds.add(thing.kind);
    return thing;
  };
  const free = (from: readonly Kind[]): Kind | undefined =>
    pick(
      from.filter(
        (kind) =>
          !kinds.has(kind) &&
          !ALIKE.some(([a, b]) => (a === kind && kinds.has(b)) || (b === kind && kinds.has(a))) &&
          !(allColor && OWN_COLOR.includes(kind)),
      ),
    );
  const color = (not?: Color): Color =>
    pick(COLORS.filter((one) => one !== not && one !== allColor))!;
  /** Never the same place for two lines. */
  const place = (some: readonly ClaimRel[] = rels, not: readonly string[] = []): Claim | null => {
    const open = claimsOf(room, some).filter(
      (claim) =>
        !spotsFor(room, claim).some((spot) => taken.has(spot)) && !not.includes(claim.piece),
    );
    // First the little word, then the place: otherwise "on" would come up all the time.
    const rel = pick([...new Set(open.map((claim) => claim.rel))]);
    const claim = pick(open.filter((one) => one.rel === rel));
    if (!claim) return null;
    for (const spot of spotsFor(room, claim)) taken.add(spot);
    return claim;
  };
  const twins = (kind: Kind, by: 'color' | 'size'): readonly [Thing, Thing] => {
    if (by === 'size') {
      const [a, b] = shuffle(random, SIZES);
      return [add({ kind, size: a! }), add({ kind, size: b! })];
    }
    const a = color();
    return [add({ kind, color: a }), add({ kind, color: color(a) })];
  };
  const single = (from: readonly Kind[], spot: Spot | null = null): Thing | null => {
    const kind = free(from);
    if (!kind) return null;
    return add(allColor && isPainted(kind) ? { kind, color: color() } : { kind }, spot);
  };
  /** Two of a kind: in rooms with everything of one colour never by size. */
  const pair = (by?: 'color' | 'size'): readonly [Thing, Thing] | null => {
    const how = by ?? (allColor || random() < 0.65 ? 'color' : 'size');
    const kind = free(how === 'color' ? PAINTED : SIZED);
    return kind ? twins(kind, how) : null;
  };

  /** Something that is in the room already, where nothing else is wanted. */
  const lie = (): Thing | null => {
    const claim = place([...PLACES, 'between']);
    return claim && single(NEEDED, spotsFor(room, claim)[0]!);
  };

  /** The pieces whose names are under a blot already. */
  const blotted: string[] = [];
  const written: (Say | null)[] = Array.from({ length: lines.length }, () => null);
  const write = (kind: LineKind, n: number): Say | null => {
    const way = Math.floor(random() * 3);
    switch (kind) {
      case 'plain': {
        const [thing, claim] = [single(KINDS.filter((one) => one !== 'spider')), place()];
        return thing && claim && { t: 'put', thing, claim, way };
      }
      case 'color':
      case 'size': {
        const [two, claim] = [pair(kind), place()];
        return two && claim && { t: 'put', thing: two[0], claim, way };
      }
      case 'notThis':
      case 'rather': {
        const [two, claim] = [pair('color'), place()];
        return two && claim && { t: kind, thing: two[0], other: two[1], claim };
      }
      case 'about': {
        const [two, claim] = [pair(), place()];
        return two && claim && { t: 'about', thing: two[0], claim };
      }
      case 'pair': {
        const two = pair();
        const [claim, to] = [place(), place()];
        return two && claim && to && { t: 'pair', thing: two[0], claim, other: two[1], to };
      }
      case 'notThere': {
        const thing = single(KINDS.filter((one) => one !== 'spider'));
        if (plan.sofa) {
          const claim = place([...SOFA, 'on'], [...room.floor.filter((piece) => piece !== 'sofa'), 'shelf']); // prettier-ignore
          if (!thing || !claim || !isRel(claim.rel)) return null;
          const not = pick(RELS.sofa.filter((rel) => rel !== claim.rel))!;
          return { t: 'notThere', thing, piece: 'sofa', not, but: claim.rel };
        }
        const claim = place(PLACES, room.floor.filter((piece) => hasRel(piece) < 2).concat('shelf' as FloorPiece)); // prettier-ignore
        if (!thing || !claim || !isRel(claim.rel)) return null;
        const [on, other] = claim.piece === 'wardrobe' ? (['on', 'in'] as const) : (['on', 'under'] as const); // prettier-ignore
        return { t: 'notThere', thing, piece: claim.piece, not: claim.rel === on ? other : on, but: claim.rel }; // prettier-ignore
      }
      case 'need': {
        const [thing, claim] = [single(NEEDED), place()];
        return thing && claim && { t: 'need', thing, claim };
      }
      case 'allColor': {
        const some = shuffle(random, PAINTED)
          .filter((one) => !kinds.has(one))
          .slice(0, 4);
        const claim = place(['on', 'in']);
        some.forEach((one, k) => add({ kind: one, color: k < 2 + (n % 2) ? allColor! : color() }));
        return claim && { t: 'allColor', color: allColor!, claim };
      }
      case 'allKind': {
        const one = free(PAINTED) as PaintedKind | undefined;
        const claim = place(['on', 'in']);
        if (!one || !claim) return null;
        for (const c of shuffle(random, COLORS.filter((some) => some !== allColor)).slice(0, 3)) add({ kind: one, color: c }); // prettier-ignore
        return { t: 'allKind', kind: one, claim };
      }
      case 'empty': {
        const claim = place(['on', 'under']);
        if (!claim || !isRel(claim.rel)) return null;
        const spot = spotsFor(room, claim)[0]!;
        if (!single(KINDS, spot) || !single(KINDS, spot)) return null;
        return { t: 'empty', rel: claim.rel as Rel, piece: claim.piece };
      }
      case 'away':
      case 'mind': {
        const kind_ = free(kind === 'mind' ? MINDED : ['spider', ...OWN_COLOR]);
        const claim = place(PLACES);
        if (!kind_ || !claim) return null;
        return { t: kind, thing: add({ kind: kind_ }, spotsFor(room, claim)[0]!) };
      }
      case 'if': {
        const there = random() < 0.5;
        const piece = pick(there ? room.floor : FLOOR_PIECES.filter((one) => !room.floor.includes(one)))!; // prettier-ignore
        const thing = single(KINDS.filter((one) => one !== 'spider'));
        const [claim, other] = [place(rels, [piece]), place(rels, [piece])];
        return thing && claim && other && { t: 'if', piece, thing, claim, other };
      }
      case 'neither': {
        const one = free(PAINTED);
        const claim = place();
        if (!one || !claim) return null;
        const [a, b, c] = shuffle(random, COLORS).map((some) => ({ kind: one, color: some }));
        for (const some of [a!, b!, c!]) add(some);
        return { t: 'neither', thing: a!, others: [b!, c!], claim };
      }
      case 'blot': {
        const thing = single(NEEDED);
        const claim = place(rels.filter((rel) => rel !== 'between'), blotted); // prettier-ignore
        if (!thing || !claim) return null;
        blotted.push(claim.piece);
        return { t: 'blot', thing, claim };
      }
      case 'there': {
        const [other, thing] = [lie(), single(NEEDED)];
        return other && thing && { t: 'same', thing, other };
      }
      case 'sameAs': {
        const others = written.flatMap((say) => (say?.t === 'put' ? [say.thing] : []));
        const [other, thing] = [pick(others), single(NEEDED)];
        return other && thing ? { t: 'same', thing, other } : null;
      }
      case 'swap': {
        const [thing, other] = [lie(), lie()];
        return thing && other && { t: 'swap', thing, other };
      }
      case 'move': {
        const from = place(PLACES);
        const claim = from && place(rels, [from.piece]);
        if (!from || !claim) return null;
        const spot = spotsFor(room, from)[0]!;
        for (let k = 0; k < 1 + (n % 2); k++) if (!single(NEEDED, spot)) return null;
        return { t: 'move', from, claim };
      }
      case 'stay': {
        const thing = lie();
        return thing && { t: 'stay', thing };
      }
      case 'chat':
        return { t: 'chat', n: Math.floor(random() * 8) };
    }
  };

  /** One of the wishes does not count any more: the last line says so. */
  const takeBack = (all: readonly Say[]): readonly Say[] | null => {
    const sort = plan.ps!;
    const puts = all.flatMap((say, n) =>
      say.t === 'put' && (sort !== 'other' || say.thing.color) ? [{ ...say, n }] : [],
    );
    const old = pick(puts);
    if (!old) return null;
    const { thing, claim, way, n } = old;
    const before = all.map((say, k): Say => (k === n ? { t: 'once', thing, claim, way } : say));
    if (sort === 'none') return [...before, { t: 'ps', sort, thing }];
    if (sort === 'place') {
      const to = place(EVERYWHERE);
      return to && [...before, { t: 'ps', sort, thing, claim: to }];
    }
    const twin = things.find(({ kind, color: c }) => kind === thing.kind && c !== thing.color)!;
    return [...before, { t: 'ps', sort, thing: twin, other: thing, claim }];
  };

  // Whole colours and kinds come first: they take the most. What points at another line comes last.
  const rank = (kind: LineKind) => (kind.startsWith('all') ? 0 : kind === 'sameAs' ? 2 : 1);
  const order = lines.map((kind, n) => ({ kind, n }));
  order.sort((a, b) => rank(a.kind) - rank(b.kind) || a.n - b.n);
  for (const { kind, n } of order) {
    const say = write(kind, n);
    if (!say) return null;
    written[n] = say;
  }
  const says = written as Say[];
  if (new Set(says.flatMap((say) => (say.t === 'chat' ? [say.n] : []))).size < lines.filter((kind) => kind === 'chat').length) return null; // prettier-ignore
  const mixed = plan.ordered ? says : shuffle(random, says);
  const all = plan.ps ? takeBack(mixed) : mixed;
  if (!all) return null;
  for (let n = 0; n < (plan.lying ?? 0); n++) if (!lie()) return null;
  for (let n = 0; n < (plan.more ?? 0); n++) if (!single(KINDS)) return null;

  const letter: Letter = {
    room,
    guest,
    lines: all,
    things: shuffle(random, things),
    start,
  };
  return plan.muddled ? muddle(letter, plan.muddled, random) : letter;
}

/** Three different pieces; `little`: with one at least under which there is room. */
function furnish(random: Random, little: boolean, sofa = false): Room {
  if (sofa) {
    // It is a wide one, too.
    const narrow = FLOOR_PIECES.filter((piece) => piece !== 'bed' && piece !== 'tub');
    return { floor: shuffle(random, ['sofa', ...shuffle(random, narrow).slice(0, 2)]) };
  }
  for (;;) {
    const floor = shuffle(random, FLOOR_PIECES).slice(0, 3);
    // Two wide ones beside each other leave no room for anything else.
    if (floor.includes('bed') && floor.includes('tub')) continue;
    if (!little || floor.filter((piece) => hasRel(piece) > 1).length > 1) return { floor };
  }
}

/** Every line fulfilled: the first place that fits for everything that is wanted. */
export function solved(letter: Letter): Where {
  const where: Record<ThingKey, Spot | null> = { ...letter.start };
  const empty = letter.lines.flatMap((say) =>
    say.t === 'empty' ? spotsFor(letter.room, say) : [],
  );
  for (const key of Object.keys(where)) if (where[key] && empty.includes(where[key])) where[key] = null; // prettier-ignore
  for (const say of letter.lines)
    for (const { key, spots } of wantsOf(letter, say)) where[key] = spots ? spots[0]! : null;
  return where;
}
/** Set up by somebody who does not read well: so many things are in the wrong place. */
function muddle(letter: Letter, mistakes: number, random: Random): Letter {
  const where = { ...solved(letter) };
  const wants = letter.lines.flatMap((say) => wantsOf(letter, say)).filter(({ spots }) => spots);
  const used = new Set(Object.values(where));
  for (const { key, spots } of shuffle(random, wants).slice(0, mistakes)) {
    const wrong = spotsOf(letter.room).filter((spot) => !spots!.includes(spot) && !used.has(spot));
    const spot = wrong[Math.floor(random() * wrong.length)]!;
    where[key] = spot;
    used.add(spot);
  }
  return { ...letter, start: where };
}
