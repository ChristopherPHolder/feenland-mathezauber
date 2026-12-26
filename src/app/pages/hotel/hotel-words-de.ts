import type { Claim, Piece } from './hotel-room';
import type { Color, Kind, PaintedKind, Size, Thing } from './hotel-things';
import { BLOT, capital, type Tongue } from './hotel-tongue';

type Gender = 'm' | 'f' | 'n';
type Noun = readonly [Gender, string];
const KIND: Readonly<Record<Kind, Noun>> = {
  cushion: ['n', 'Kissen'],
  blanket: ['f', 'Decke'],
  book: ['n', 'Buch'],
  candle: ['f', 'Kerze'],
  cup: ['f', 'Tasse'],
  ball: ['m', 'Ball'],
  hat: ['m', 'Hut'],
  umbrella: ['m', 'Schirm'],
  teddy: ['m', 'Teddy'],
  flower: ['f', 'Blume'],
  lamp: ['f', 'Lampe'],
  clock: ['m', 'Wecker'],
  apple: ['m', 'Apfel'],
  cake: ['m', 'Kuchen'],
  guitar: ['f', 'Gitarre'],
  broom: ['m', 'Besen'],
  key: ['m', 'Schlüssel'],
  spider: ['f', 'Spinne'],
};
const PIECE: Readonly<Record<Piece, Noun>> = {
  bed: ['n', 'Bett'],
  table: ['m', 'Tisch'],
  chair: ['m', 'Stuhl'],
  chest: ['f', 'Truhe'],
  tub: ['f', 'Badewanne'],
  wardrobe: ['m', 'Schrank'],
  shelf: ['n', 'Regal'],
  sofa: ['n', 'Sofa'],
};
/** What a piece of furniture is there for, when nobody can read its name. */
const USE: Readonly<Record<Piece, string>> = {
  bed: 'Darin *schlafe* ich.',
  table: 'Alle *sitzen darum herum* und essen.',
  chair: 'Darauf *sitze* ich am Tisch.',
  chest: 'Sie hat einen *Deckel* und ein *Schloss*.',
  tub: 'Darin *wasche* ich mich.',
  wardrobe: 'Darin *hängt mein Mantel*.',
  shelf: 'Es *hängt an der Wand*.',
  sofa: 'Es ist weich, und *drei können darauf sitzen*.',
};
const ADJ: Readonly<Record<Color | Size, string>> = {
  red: 'rot',
  blue: 'blau',
  green: 'grün',
  yellow: 'gelb',
  big: 'groß',
  small: 'klein',
};
const NOM: Readonly<Record<Gender, string>> = { m: 'der', f: 'die', n: 'das' };
const ACC: Readonly<Record<Gender, string>> = { m: 'den', f: 'die', n: 'das' };
const DAT: Readonly<Record<Gender, string>> = { m: 'dem', f: 'der', n: 'dem' };
const IT: Readonly<Record<Gender, string>> = { m: 'er', f: 'sie', n: 'es' };
const PREP = { on: 'auf', under: 'unter', in: 'in', behind: 'hinter', before: 'vor' } as const;
const THERE = { on: 'darauf', under: 'darunter', in: 'hinein', behind: 'dahinter', before: 'davor' } as const; // prettier-ignore

const NEED: Readonly<Partial<Record<Kind, string>>> = {
  cushion: 'Ich brauche etwas Weiches *für den Kopf* zum Schlafen.',
  blanket: 'Ich brauche etwas, das mich im Bett *warm hält*.',
  book: 'Ich hätte gern etwas zum *Lesen*.',
  candle: 'Nachts brauche ich etwas, das *leuchtet*.',
  lamp: 'Nachts brauche ich etwas, das *leuchtet*.',
  cup: 'Ich hätte gern etwas, *aus dem man trinkt*.',
  ball: 'Ich hätte gern etwas zum *Werfen und Fangen*.',
  hat: 'Ich brauche etwas, das man *auf dem Kopf trägt*.',
  umbrella: 'Ich brauche etwas, das mich bei *Regen* trocken hält.',
  teddy: 'Ich hätte gern etwas zum *Kuscheln*.',
  flower: 'Ich hätte gern etwas, das *wächst und blüht*.',
  clock: 'Ich brauche etwas, das mich pünktlich *weckt*.',
  apple: 'Ich hätte gern etwas *Obst*.',
  cake: 'Ich hätte gern etwas *Süßes* zum Geburtstag.',
  guitar: 'Ich hätte gern etwas zum *Musikmachen*.',
  broom: 'Ich brauche etwas, um den Boden zu *fegen*.',
  key: 'Ich brauche etwas, um die Tür *abzuschließen*.',
};
const MIND: Readonly<Partial<Record<Kind, string>>> = {
  spider: 'Ich habe Angst vor allem, was *acht Beine* hat.',
  clock: 'Ich kann nicht schlafen, wenn etwas *tickt*.',
  flower: 'Ich muss niesen, wenn etwas *blüht*.',
  guitar: 'Bitte *keine Musik* in der Nacht!',
  cake: 'Ich darf nichts *Süßes* essen.',
};
const CHAT = [
  'Ich bin mit dem Nachtzug gekommen.',
  'Meine Tante schnarcht wie ein Bär.',
  'Gestern habe ich in einem Koffer geschlafen.',
  'Ich bin schon 312 Jahre alt.',
  'Mein Bruder hat Angst im Dunkeln.',
  'Oben über dem See war es sehr windig.',
  'Ich kann durch Wände schweben.',
  'Zu Hause wohne ich in einem alten Uhrturm.',
];
const PLURAL: Readonly<Record<PaintedKind, string>> = {
  cushion: 'Kissen',
  blanket: 'Decken',
  book: 'Bücher',
  candle: 'Kerzen',
  cup: 'Tassen',
  ball: 'Bälle',
  hat: 'Hüte',
  umbrella: 'Schirme',
};

/** "roter", "kleine blaue": after der, die, das only -e, after den also -en. */
const words = ({ kind, size, color }: Thing, accusative = false) => {
  const end = accusative && KIND[kind][0] === 'm' ? 'en' : 'e';
  return [size, color].flatMap((one) => (one ? [ADJ[one] + end] : [])).join(' ');
};
const plain = (thing: Thing, accusative = false) =>
  [words(thing, accusative), KIND[thing.kind][1]].filter(Boolean).join(' ');
const nom = (thing: Thing) => `${NOM[KIND[thing.kind][0]]} *${plain(thing)}*`;
const acc = (thing: Thing) => `${ACC[KIND[thing.kind][0]]} *${plain(thing, true)}*`;
const oneOf = (thing: Thing) => `${NOM[KIND[thing.kind][0]]} *${words(thing)}*`;
const oneAcc = (thing: Thing) => `${ACC[KIND[thing.kind][0]]} *${words(thing, true)}*`;
const it = ({ kind }: Thing) => IT[KIND[kind][0]];

/** Where to: auf den Tisch. */
const to = (claim: Claim): string => {
  const the = (piece: Piece) => `${ACC[PIECE[piece][0]]} ${PIECE[piece][1]}`;
  switch (claim.rel) {
    case 'beside':
      return `*neben* ${the(claim.piece)}`;
    case 'left':
      return `*links* neben ${the(claim.piece)}`;
    case 'right':
      return `*rechts* neben ${the(claim.piece)}`;
    case 'between':
      return `*zwischen* ${the(claim.piece)} und ${the(claim.other)}`;
    default:
      return `*${PREP[claim.rel]}* ${the(claim.piece)}`;
  }
};
/** Where: auf dem Tisch. */
const at = (claim: Claim): string => {
  const the = (piece: Piece) => `${DAT[PIECE[piece][0]]} ${PIECE[piece][1]}`;
  switch (claim.rel) {
    case 'beside':
      return `*neben* ${the(claim.piece)}`;
    case 'left':
      return `*links* neben ${the(claim.piece)}`;
    case 'right':
      return `*rechts* neben ${the(claim.piece)}`;
    case 'between':
      return `*zwischen* ${the(claim.piece)} und ${the(claim.other)}`;
    case 'in':
      return PIECE[claim.piece][0] === 'f'
        ? `*in* ${the(claim.piece)}`
        : `*im* ${PIECE[claim.piece][1]}`;
    default:
      return `*${PREP[claim.rel]}* ${the(claim.piece)}`;
  }
};

export const german: Tongue = {
  name: (thing) => `${NOM[KIND[thing.kind][0]]} ${plain(thing)}`,
  piece: (piece) => PIECE[piece][1],
  say(say) {
    switch (say.t) {
      case 'put':
      case 'once':
        return [
          `${nom(say.thing)} kommt ${to(say.claim)}.`,
          `bring ${acc(say.thing)} bitte ${to(say.claim)}.`,
          `ich hätte gern ${acc(say.thing)} ${at(say.claim)}.`,
        ][say.way % 3]!;
      case 'notThis':
        return `${NOM[KIND[say.thing.kind][0]]} ${KIND[say.thing.kind][1]} kommt ${to(say.claim)}, aber *nicht* ${oneOf(say.other)}.`;
      case 'notThere': {
        const [gender, piece] = PIECE[say.piece];
        return `${nom(say.thing)} kommt *nicht* ${PREP[say.not]} ${ACC[gender]} ${piece}, sondern *${THERE[say.but]}*.`;
      }
      case 'about': {
        const [gender, noun] = KIND[say.thing.kind];
        return `${gender === 'f' ? 'meine' : 'mein'} ${noun} ist *${ADJ[say.thing.color ?? say.thing.size!]}*. ${IT[gender].replace(/^./, (c) => c.toUpperCase())} kommt ${to(say.claim)}.`;
      }
      case 'pair':
        return `${nom(say.thing)} kommt ${to(say.claim)}, und ${oneOf(say.other)} kommt ${to(say.to)}.`;
      case 'need':
        return `${NEED[say.thing.kind]} Das kommt ${to(say.claim)}.`;
      case 'allColor':
        return `*alles*, was *${ADJ[say.color]}* ist, kommt ${to(say.claim)}.`;
      case 'allKind':
        return `*alle* *${PLURAL[say.kind]}* kommen ${to(say.claim)}.`;
      case 'empty':
        return `${at(say)} soll *nichts* sein.`;
      case 'away':
        return `bitte bring ${acc(say.thing)} *weg*.`;
      case 'mind':
        return `${MIND[say.thing.kind]} Bitte bring das *weg*!`;
      case 'if': {
        const [gender, piece] = PIECE[say.piece];
        const a = { m: 'einen', f: 'eine', n: 'ein' }[gender];
        return `gibt es im Zimmer ${a} *${piece}*? Dann kommt ${nom(say.thing)} ${to(say.claim)}. Wenn *nicht*, kommt ${it(say.thing)} ${to(say.other)}.`;
      }
      case 'rather':
        return `mein Bruder mag ${ACC[KIND[say.other.kind][0]]} ${plain(say.other, true)}. Ich mag *lieber* ${oneAcc(say.thing)}. ${it(say.thing).replace(/^./, (c) => c.toUpperCase())} kommt ${to(say.claim)}.`;
      case 'neither': {
        const [gender, noun] = KIND[say.thing.kind];
        const [a, b] = say.others;
        return `${gender === 'f' ? 'meine' : 'mein'} ${noun} ist *weder ${ADJ[a.color!]} noch ${ADJ[b.color!]}*. ${capital(IT[gender])} kommt ${to(say.claim)}.`;
      }
      case 'same':
        return `${nom(say.thing)} kommt an *denselben Platz* wie ${nom(say.other)}.`;
      case 'blot':
        return `${nom(say.thing)} kommt ${to(say.claim).replace(PIECE[say.claim.piece][1], BLOT)}. ${USE[say.claim.piece]}`;
      case 'swap':
        return `${nom(say.thing)} und ${nom(say.other)} *tauschen* die Plätze.`;
      case 'move':
        return `*alles*, was ${at(say.from)} ist, kommt ${to(say.claim)}.`;
      case 'stay':
        return `${nom(say.thing)} *bleibt*, wo ${it(say.thing)} ist.`;
      case 'ps':
        return `PS: *Ach nein!* ${
          say.sort === 'place'
            ? `${capital(nom(say.thing))} kommt *doch lieber* ${to(say.claim)}.`
            : say.sort === 'none'
              ? `${capital(acc(say.thing))} brauche ich *doch nicht*.`
              : `*Nicht* ${NOM[KIND[say.other.kind][0]]} ${plain(say.other)}, *sondern* ${oneOf(say.thing)}!`
        }`;
      case 'chat':
        return CHAT[say.n % CHAT.length]!;
    }
  },
};
