import type { Claim, Piece, Rel, Room, Spot } from './hotel-room';
import { spotsFor } from './hotel-room';
import { type Color, keyOf, type PaintedKind, type Thing, type ThingKey } from './hotel-things';

/** What a line of a letter says. `hotel-words*.ts` turns it into a sentence of each language. */
export type Say =
  /** The red ball goes on the bed. There is more than one way to say it (`way`). */
  | { readonly t: 'put'; readonly thing: Thing; readonly claim: Claim; readonly way: number }
  /** The ball goes on the bed, but not the red one. `thing` is the one that is wanted. */
  | { readonly t: 'notThis'; readonly thing: Thing; readonly other: Thing; readonly claim: Claim }
  /** The ball does not go on the bed, but under it. */
  | {
      readonly t: 'notThere';
      readonly thing: Thing;
      readonly piece: Piece;
      readonly not: Rel;
      readonly but: Rel;
    }
  /** My ball is red. It goes on the bed. */
  | { readonly t: 'about'; readonly thing: Thing; readonly claim: Claim }
  /** The red ball goes on the bed, the blue one under the table. */
  | {
      readonly t: 'pair';
      readonly thing: Thing;
      readonly claim: Claim;
      readonly other: Thing;
      readonly to: Claim;
    }
  /** I need something to read. It goes on the bed. */
  | { readonly t: 'need'; readonly thing: Thing; readonly claim: Claim }
  /** Everything red goes on the bed; all the books go on the bed. */
  | { readonly t: 'allColor'; readonly color: Color; readonly claim: Claim }
  | { readonly t: 'allKind'; readonly kind: PaintedKind; readonly claim: Claim }
  /** There must be nothing under the bed. */
  | { readonly t: 'empty'; readonly rel: Rel; readonly piece: Piece }
  /** Please take the spider away. */
  | { readonly t: 'away'; readonly thing: Thing }
  /** I cannot sleep when something ticks. Please take it away. */
  | { readonly t: 'mind'; readonly thing: Thing }
  /** Is there a bed in the room? Then the ball goes … If not, it goes … */
  | {
      readonly t: 'if';
      readonly piece: Piece;
      readonly thing: Thing;
      readonly claim: Claim;
      readonly other: Claim;
    }
  /** My brother likes the blue ball. I like the red one better. It goes on the bed. */
  | { readonly t: 'rather'; readonly thing: Thing; readonly other: Thing; readonly claim: Claim }
  /** My hat is neither red nor blue. It goes on the bed. There are three of them. */
  | {
      readonly t: 'neither';
      readonly thing: Thing;
      readonly others: readonly [Thing, Thing];
      readonly claim: Claim;
    }
  /** The key goes in the same place as the lamp. */
  | { readonly t: 'same'; readonly thing: Thing; readonly other: Thing }
  /** The hat goes under the (ink blot). That is where I sleep. */
  | { readonly t: 'blot'; readonly thing: Thing; readonly claim: Claim }
  /** The hat and the ball swap places; everything on the bed goes …; the lamp stays where it is. */
  | { readonly t: 'swap'; readonly thing: Thing; readonly other: Thing }
  | { readonly t: 'move'; readonly from: Claim; readonly claim: Claim }
  | { readonly t: 'stay'; readonly thing: Thing }
  /** Said like `put`, but the last line of the letter takes it back. */
  | { readonly t: 'once'; readonly thing: Thing; readonly claim: Claim; readonly way: number }
  /** P.S.: No, wait! Another place, nothing at all, or the other one of the two. */
  | { readonly t: 'ps'; readonly sort: 'place'; readonly thing: Thing; readonly claim: Claim }
  | { readonly t: 'ps'; readonly sort: 'none'; readonly thing: Thing }
  | {
      readonly t: 'ps';
      readonly sort: 'other';
      readonly thing: Thing;
      readonly other: Thing;
      readonly claim: Claim;
    }
  /** Something that has nothing to do with the room. */
  | { readonly t: 'chat'; readonly n: number };
export type SayKind = Say['t'];

export interface Letter {
  readonly room: Room;
  /** Who has written it, by number from 1. */
  readonly guest: number;
  readonly lines: readonly Say[];
  /** Everything there is, in the order of the trolley. */
  readonly things: readonly Thing[];
  /** Where it is at first; null is the trolley. */
  readonly start: Where;
}
export type Where = Readonly<Record<ThingKey, Spot | null>>;

export interface Want {
  readonly key: ThingKey;
  readonly spots: readonly Spot[] | null;
}
/** Where a line wants which things; for `away` the place is null: out of the room. */
export function wantsOf(letter: Letter, say: Say): readonly Want[] {
  const { room, things, lines, start } = letter;
  /** Where something was when the letter was opened. */
  const was = (thing: Thing): readonly Spot[] => [start[keyOf(thing)] ?? []].flat();
  const at = (thing: Thing, claim: Claim) => ({ key: keyOf(thing), spots: spotsFor(room, claim) });
  switch (say.t) {
    case 'put':
    case 'notThis':
    case 'about':
    case 'need':
    case 'rather':
    case 'neither':
    case 'blot':
      return [at(say.thing, say.claim)];
    case 'notThere':
      return [at(say.thing, { rel: say.but, piece: say.piece })];
    case 'pair':
      return [at(say.thing, say.claim), at(say.other, say.to)];
    case 'allColor':
      return things.filter(({ color }) => color === say.color).map((one) => at(one, say.claim));
    case 'allKind':
      return things.filter(({ kind }) => kind === say.kind).map((one) => at(one, say.claim));
    case 'away':
    case 'mind':
      return [{ key: keyOf(say.thing), spots: null }];
    case 'if':
      return [at(say.thing, hasPiece(room, say.piece) ? say.claim : say.other)];
    case 'same': {
      const there = lines
        .flatMap((one) => (one.t === 'same' ? [] : wantsOf(letter, one)))
        .find(({ key }) => key === keyOf(say.other));
      return [{ key: keyOf(say.thing), spots: there?.spots ?? was(say.other) }];
    }
    case 'swap':
      return [
        { key: keyOf(say.thing), spots: was(say.other) },
        { key: keyOf(say.other), spots: was(say.thing) },
      ];
    case 'move': {
      const from = spotsFor(room, say.from);
      return things
        .filter((thing) => was(thing).some((spot) => from.includes(spot)))
        .map((one) => at(one, say.claim));
    }
    case 'stay':
      return [{ key: keyOf(say.thing), spots: was(say.thing) }];
    case 'ps':
      return say.sort === 'none'
        ? [{ key: keyOf(say.thing), spots: null }]
        : [
            at(say.thing, say.claim),
            ...(say.sort === 'other' ? [{ key: keyOf(say.other), spots: null }] : []),
          ];
    // What counts instead is in the last line.
    case 'once':
    case 'empty':
    case 'chat':
      return [];
  }
}
export const hasPiece = ({ floor }: Room, piece: Piece): boolean =>
  piece === 'shelf' || (floor as readonly Piece[]).includes(piece);

/** What a line that was taken back means by now. */
const meant = ({ lines }: Letter, say: Say): Say =>
  say.t === 'once' ? (lines.find(({ t }) => t === 'ps') ?? say) : say;
/** Whether it matters for a line where this thing is. */
export const isAbout = (letter: Letter, say: Say, thing: ThingKey): boolean =>
  say.t === 'empty' ||
  (say.t === 'same' && keyOf(say.other) === thing) ||
  wantsOf(letter, meant(letter, say)).some(({ key }) => key === thing);

/** Is this line fulfilled? */
export function isDone(letter: Letter, where: Where, line: Say): boolean {
  const say = meant(letter, line);
  if (say.t === 'same') {
    // Together is what counts, wherever that is.
    const spot = where[keyOf(say.thing)];
    return !!spot && spot === where[keyOf(say.other)];
  }
  if (say.t === 'empty') {
    const spots = spotsFor(letter.room, say);
    return !Object.values(where).some((spot) => spot && spots.includes(spot));
  }
  return wantsOf(letter, say).every(({ key, spots }) => {
    const spot = where[key];
    return spots ? !!spot && spots.includes(spot) : !spot;
  });
}
/** What stands in the room although nobody has asked for it. What was there before may stay. */
export function extrasOf(letter: Letter, where: Where): readonly ThingKey[] {
  const wanted = new Set(
    letter.lines.flatMap((say) => wantsOf(letter, say).flatMap(({ key, spots }) => (spots ? [key] : []))), // prettier-ignore
  );
  return letter.things
    .map(keyOf)
    .filter((key) => where[key] && !letter.start[key] && !wanted.has(key));
}
/** Things change places in this letter, so a print in the dust shows where each of them was. */
export const isMoving = ({ lines }: Letter): boolean =>
  lines.some(({ t }) => t === 'swap' || t === 'move' || t === 'stay');
/** A line that asks for nothing. */
export const isChat = ({ t }: Say): boolean => t === 'chat';
