import type { Claim, FloorPiece, Piece } from './hotel-room';
import type { Kind, PaintedKind, Thing } from './hotel-things';
import { BLOT, type Tongue } from './hotel-tongue';

const KIND: Readonly<Record<Kind, string>> = {
  cushion: 'cushion',
  blanket: 'blanket',
  book: 'book',
  candle: 'candle',
  cup: 'cup',
  ball: 'ball',
  hat: 'hat',
  umbrella: 'umbrella',
  teddy: 'teddy',
  flower: 'flower',
  lamp: 'lamp',
  clock: 'alarm clock',
  apple: 'apple',
  cake: 'cake',
  guitar: 'guitar',
  broom: 'broom',
  key: 'key',
  spider: 'spider',
};
const PIECE: Readonly<Record<Piece, string>> = {
  bed: 'bed',
  table: 'table',
  chair: 'chair',
  chest: 'chest',
  tub: 'bathtub',
  wardrobe: 'wardrobe',
  shelf: 'shelf',
  sofa: 'sofa',
};
const PREP = { on: 'on', under: 'under', in: 'in', behind: 'behind', before: 'in front of' } as const; // prettier-ignore
/** What a piece of furniture is there for, when nobody can read its name. */
const USE: Readonly<Record<Piece, string>> = {
  bed: 'That is where I *sleep*.',
  table: 'We all *sit round it* to eat.',
  chair: 'That is what I *sit* on at the table.',
  chest: 'It has a *lid* and a *lock*.',
  tub: 'That is where I *wash* myself.',
  wardrobe: 'My *coat* hangs in it.',
  shelf: 'It *hangs on the wall*.',
  sofa: 'It is soft, and *three can sit* on it.',
};
/** What somebody says who wants this thing without naming it. */
const NEED: Readonly<Partial<Record<Kind, string>>> = {
  cushion: 'I need something soft to *lay my head on*.',
  blanket: 'I need something that *keeps me warm* in bed.',
  book: 'I would like something to *read*.',
  candle: 'At night I need something that *gives light*.',
  lamp: 'At night I need something that *gives light*.',
  cup: 'I would like something to *drink from*.',
  ball: 'I would like something to *throw and catch*.',
  hat: 'I need something to *wear on my head*.',
  umbrella: 'I need something that keeps me dry in the *rain*.',
  teddy: 'I would like something to *cuddle*.',
  flower: 'I would like something that *grows and blooms*.',
  clock: 'I need something that *wakes me up* on time.',
  apple: 'I would like to eat some *fruit*.',
  cake: 'I would like something *sweet* for my birthday.',
  guitar: 'I would like something to *make music* with.',
  broom: 'I need something to *sweep* the floor with.',
  key: 'I need something to *lock* the door with.',
};
const MIND: Readonly<Partial<Record<Kind, string>>> = {
  spider: 'I am scared of everything with *eight legs*.',
  clock: 'I cannot sleep when something *ticks*.',
  flower: 'I sneeze when something *blooms*.',
  guitar: 'Please, *no music* at night!',
  cake: 'I must not eat anything *sweet*.',
};
const CHAT = [
  'I came on the night train.',
  'My aunt snores like a bear.',
  'Last night I slept in a suitcase.',
  'I am already 312 years old.',
  'My brother is afraid of the dark.',
  'It was very windy up there above the lake.',
  'I can float through walls.',
  'At home I live in an old clock tower.',
];
const PLURAL: Readonly<Record<PaintedKind, string>> = {
  cushion: 'cushions',
  blanket: 'blankets',
  book: 'books',
  candle: 'candles',
  cup: 'cups',
  ball: 'balls',
  hat: 'hats',
  umbrella: 'umbrellas',
};

const words = ({ size, color }: Thing) => [size, color].filter(Boolean).join(' ');
const plain = (thing: Thing) => [words(thing), KIND[thing.kind]].filter(Boolean).join(' ');
const the = (thing: Thing) => `the *${plain(thing)}*`;
const one = (thing: Thing) => `the *${words(thing)}* one`;
const place = (claim: Claim): string => {
  const piece = `the ${PIECE[claim.piece]}`;
  switch (claim.rel) {
    case 'beside':
      return `*next to* ${piece}`;
    case 'left':
      return `next to ${piece}, on the *left*`;
    case 'right':
      return `next to ${piece}, on the *right*`;
    case 'between':
      return `*between* ${piece} and the ${PIECE[claim.other]}`;
    default:
      return `*${PREP[claim.rel]}* ${piece}`;
  }
};

export const english: Tongue = {
  name: (thing) => `the ${plain(thing)}`,
  piece: (piece: Piece) => PIECE[piece],
  say(say) {
    switch (say.t) {
      case 'put':
      case 'once':
        return [
          `${the(say.thing)} goes ${place(say.claim)}.`,
          `please put ${the(say.thing)} ${place(say.claim)}.`,
          `I would like to have ${the(say.thing)} ${place(say.claim)}.`,
        ][say.way % 3]!;
      case 'notThis':
        return `the ${KIND[say.thing.kind]} goes ${place(say.claim)}, but *not* ${one(say.other)}.`;
      case 'notThere':
        return `${the(say.thing)} does *not* go ${PREP[say.not]} the ${PIECE[say.piece]}, but *${PREP[say.but]}* it.`;
      case 'about':
        return `my ${KIND[say.thing.kind]} is *${say.thing.color ?? say.thing.size}*. It goes ${place(say.claim)}.`;
      case 'pair':
        return `${the(say.thing)} goes ${place(say.claim)}, and ${one(say.other)} goes ${place(say.to)}.`;
      case 'need':
        return `${NEED[say.thing.kind]} It goes ${place(say.claim)}.`;
      case 'allColor':
        return `*everything* *${say.color}* goes ${place(say.claim)}.`;
      case 'allKind':
        return `*all* the *${PLURAL[say.kind]}* go ${place(say.claim)}.`;
      case 'empty':
        return `there must be *nothing* *${PREP[say.rel]}* the ${PIECE[say.piece]}.`;
      case 'away':
        return `please take ${the(say.thing)} *away*.`;
      case 'mind':
        return `${MIND[say.thing.kind]} Please take it *away*!`;
      case 'if':
        return `is there a *${PIECE[say.piece as FloorPiece]}* in the room? Then ${the(say.thing)} goes ${place(say.claim)}. If *not*, it goes ${place(say.other)}.`;
      case 'rather':
        return `my brother likes the ${plain(say.other)}. I like ${one(say.thing)} *better*. It goes ${place(say.claim)}.`;
      case 'neither':
        return `my ${KIND[say.thing.kind]} is *neither ${say.others[0].color} nor ${say.others[1].color}*. It goes ${place(say.claim)}.`;
      case 'same':
        return `${the(say.thing)} goes in the *same place* as ${the(say.other)}.`;
      case 'blot':
        return `${the(say.thing)} goes ${place(say.claim).replace(PIECE[say.claim.piece], BLOT)}. ${USE[say.claim.piece]}`;
      case 'swap':
        return `${the(say.thing)} and ${the(say.other)} *swap* places.`;
      case 'move':
        return `*everything* that is ${place(say.from)} goes ${place(say.claim)}.`;
      case 'stay':
        return `${the(say.thing)} *stays* where it is.`;
      case 'ps':
        return `P.S.: *No, wait!* ${
          say.sort === 'place'
            ? `The *${plain(say.thing)}* goes ${place(say.claim)} *instead*.`
            : say.sort === 'none'
              ? `I do *not* need ${the(say.thing)} any more.`
              : `*Not* the ${plain(say.other)}, but ${one(say.thing)}!`
        }`;
      case 'chat':
        return CHAT[say.n % CHAT.length]!;
    }
  },
};
