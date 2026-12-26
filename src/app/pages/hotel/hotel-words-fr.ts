import type { Claim, Piece } from './hotel-room';
import type { Color, Kind, PaintedKind, Size, Thing } from './hotel-things';
import { BLOT, capital, type Tongue } from './hotel-tongue';

type Noun = readonly ['m' | 'f', string];
const KIND: Readonly<Record<Kind, Noun>> = {
  cushion: ['m', 'coussin'],
  blanket: ['f', 'couverture'],
  book: ['m', 'livre'],
  candle: ['f', 'bougie'],
  cup: ['f', 'tasse'],
  ball: ['m', 'ballon'],
  hat: ['m', 'chapeau'],
  umbrella: ['m', 'parapluie'],
  teddy: ['m', 'nounours'],
  flower: ['f', 'fleur'],
  lamp: ['f', 'lampe'],
  clock: ['m', 'réveil'],
  apple: ['f', 'pomme'],
  cake: ['m', 'gâteau'],
  guitar: ['f', 'guitare'],
  broom: ['m', 'balai'],
  key: ['f', 'clé'],
  spider: ['f', 'araignée'],
};
const PIECE: Readonly<Record<Piece, Noun>> = {
  bed: ['m', 'lit'],
  table: ['f', 'table'],
  chair: ['f', 'chaise'],
  chest: ['m', 'coffre'],
  tub: ['f', 'baignoire'],
  wardrobe: ['f', 'armoire'],
  shelf: ['f', 'étagère'],
  sofa: ['m', 'canapé'],
};
/** What a piece of furniture is there for, when nobody can read its name. */
const USE: Readonly<Record<Piece, string>> = {
  bed: 'C’est là que je *dors*.',
  table: 'On *s’assoit autour* pour manger.',
  chair: 'Je *m’assois dessus* pour manger à table.',
  chest: 'Il a un *couvercle* et une *serrure*.',
  tub: 'C’est là que je *me lave*.',
  wardrobe: 'J’y *suspends mon manteau*.',
  shelf: 'Elle est *accrochée au mur*.',
  sofa: 'Il est mou, et *on y tient à trois*.',
};
const COLOR: Readonly<Record<Color, Readonly<Record<'m' | 'f', string>>>> = {
  red: { m: 'rouge', f: 'rouge' },
  blue: { m: 'bleu', f: 'bleue' },
  green: { m: 'vert', f: 'verte' },
  yellow: { m: 'jaune', f: 'jaune' },
};
const SIZE: Readonly<Record<Size, Readonly<Record<'m' | 'f', string>>>> = {
  big: { m: 'grand', f: 'grande' },
  small: { m: 'petit', f: 'petite' },
};
const PREP = { on: 'sur', under: 'sous', in: 'dans', behind: 'derrière', before: 'devant' } as const; // prettier-ignore
const THERE = { on: 'dessus', under: 'dessous', in: 'dedans', behind: 'derrière', before: 'devant' } as const; // prettier-ignore

const NEED: Readonly<Partial<Record<Kind, string>>> = {
  cushion: 'Il me faut quelque chose de doux pour *poser ma tête*.',
  blanket: 'Il me faut quelque chose qui me *tienne chaud* au lit.',
  book: 'J’aimerais avoir quelque chose à *lire*.',
  candle: 'La nuit, il me faut quelque chose qui *éclaire*.',
  lamp: 'La nuit, il me faut quelque chose qui *éclaire*.',
  cup: 'Il me faut quelque chose pour *boire*.',
  ball: 'J’aimerais avoir quelque chose à *lancer et à rattraper*.',
  hat: 'Il me faut quelque chose à mettre *sur la tête*.',
  umbrella: 'Il me faut quelque chose contre la *pluie*.',
  teddy: 'J’aimerais avoir quelque chose à *câliner*.',
  flower: 'J’aimerais avoir quelque chose qui *pousse et fleurit*.',
  clock: 'Il me faut quelque chose qui me *réveille* à l’heure.',
  apple: 'J’aimerais avoir un *fruit*.',
  cake: 'Je voudrais quelque chose de *sucré* pour mon anniversaire.',
  guitar: 'J’aimerais avoir quelque chose pour *faire de la musique*.',
  broom: 'Il me faut quelque chose pour *balayer* le sol.',
  key: 'Il me faut quelque chose pour *fermer* la porte.',
};
const MIND: Readonly<Partial<Record<Kind, string>>> = {
  spider: 'J’ai peur de tout ce qui a *huit pattes*.',
  clock: 'Je ne peux pas dormir si quelque chose fait *tic-tac*.',
  flower: 'J’éternue quand quelque chose *fleurit*.',
  guitar: 'La nuit, *pas de musique* !',
  cake: 'Je ne dois rien manger de *sucré*.',
};
const CHAT = [
  'J’ai pris le train de nuit.',
  'Ma tante ronfle comme un ours.',
  'Hier, j’ai dormi dans une valise.',
  'J’ai déjà 312 ans.',
  'Mon frère a peur du noir.',
  'Il y avait beaucoup de vent au-dessus du lac.',
  'Je peux passer à travers les murs.',
  'Chez moi, j’habite dans une vieille tour.',
];
const PLURAL: Readonly<Record<PaintedKind, string>> = {
  cushion: 'coussins',
  blanket: 'couvertures',
  book: 'livres',
  candle: 'bougies',
  cup: 'tasses',
  ball: 'ballons',
  hat: 'chapeaux',
  umbrella: 'parapluies',
};

/** "le", "la" or "l’": the vowel is what counts, and it is that of the word that follows. */
const le = (gender: 'm' | 'f', next: string) =>
  /^[aeiouéèêh]/i.test(next) ? 'l’' : gender === 'f' ? 'la ' : 'le ';
const du = (piece: Piece) => {
  const [gender, noun] = PIECE[piece];
  const article = le(gender, noun);
  return article === 'le ' ? `du ${noun}` : `de ${article}${noun}`;
};
const thePiece = (piece: Piece) => le(...PIECE[piece]) + PIECE[piece][1];

/** The size stands before the word, the colour after it. */
const plain = ({ kind, size, color }: Thing) => {
  const [gender, noun] = KIND[kind];
  return [size && SIZE[size][gender], noun, color && COLOR[color][gender]]
    .filter(Boolean)
    .join(' ');
};
const the = (thing: Thing) => `${le(KIND[thing.kind][0], plain(thing))}*${plain(thing)}*`;
const oneOf = ({ kind, size, color }: Thing) => {
  const [gender] = KIND[kind];
  const words = [size && SIZE[size][gender], color && COLOR[color][gender]].filter(Boolean);
  return `${gender === 'f' ? 'la' : 'le'} *${words.join(' ')}*`;
};
const it = ({ kind }: Thing) => (KIND[kind][0] === 'f' ? 'elle' : 'il');
const place = (claim: Claim): string => {
  switch (claim.rel) {
    case 'beside':
      return `*à côté* ${du(claim.piece)}`;
    case 'left':
      return `à côté ${du(claim.piece)}, à *gauche*`;
    case 'right':
      return `à côté ${du(claim.piece)}, à *droite*`;
    case 'between':
      return `*entre* ${thePiece(claim.piece)} et ${thePiece(claim.other)}`;
    default:
      return `*${PREP[claim.rel]}* ${thePiece(claim.piece)}`;
  }
};
/** "du chapeau", "de la lampe", "de l’étoile". */
const ofThe = (thing: Thing) => {
  const article = le(KIND[thing.kind][0], plain(thing));
  return `${article === 'le ' ? 'du ' : `de ${article}`}*${plain(thing)}*`;
};

export const frenchTongue: Tongue = {
  name: (thing) => le(KIND[thing.kind][0], plain(thing)) + plain(thing),
  piece: (piece) => PIECE[piece][1],
  say(say) {
    switch (say.t) {
      case 'put':
      case 'once':
        return [
          `${the(say.thing)} va ${place(say.claim)}.`,
          `mets ${the(say.thing)} ${place(say.claim)}, s’il te plaît.`,
          `j’aimerais avoir ${the(say.thing)} ${place(say.claim)}.`,
        ][say.way % 3]!;
      case 'notThis':
        return `${le(...KIND[say.thing.kind])}${KIND[say.thing.kind][1]} va ${place(say.claim)}, mais *pas* ${oneOf(say.other)}.`;
      case 'notThere':
        return `${the(say.thing)} ne va *pas* ${PREP[say.not]} ${thePiece(say.piece)}, mais *${THERE[say.but]}*.`;
      case 'about': {
        const { kind, color, size } = say.thing;
        const [gender, noun] = KIND[kind];
        const word = color ? COLOR[color][gender] : SIZE[size!][gender];
        return `${gender === 'f' ? 'ma' : 'mon'} ${noun} est *${word}*. ${capital(it(say.thing))} va ${place(say.claim)}.`;
      }
      case 'pair':
        return `${the(say.thing)} va ${place(say.claim)}, et ${oneOf(say.other)} va ${place(say.to)}.`;
      case 'need':
        return `${NEED[say.thing.kind]} Ça va ${place(say.claim)}.`;
      case 'allColor':
        return `*tout* ce qui est *${COLOR[say.color].m}* va ${place(say.claim)}.`;
      case 'allKind':
        return `*${KIND[say.kind][0] === 'f' ? 'toutes' : 'tous'}* les *${PLURAL[say.kind]}* vont ${place(say.claim)}.`;
      case 'empty':
        return `je ne veux *rien* ${place(say)}.`;
      case 'away':
        return `*enlève* ${the(say.thing)}, s’il te plaît.`;
      case 'mind':
        return `${MIND[say.thing.kind]} *Enlève* ça, s’il te plaît !`;
      case 'if': {
        const [gender, piece] = PIECE[say.piece];
        return `y a-t-il ${gender === 'f' ? 'une' : 'un'} *${piece}* dans la chambre ? Alors ${the(say.thing)} va ${place(say.claim)}. *Sinon*, ${it(say.thing)} va ${place(say.other)}.`;
      }
      case 'rather':
        return `mon frère aime ${le(KIND[say.other.kind][0], plain(say.other))}${plain(say.other)}. Moi, je *préfère* ${oneOf(say.thing)}. ${capital(it(say.thing))} va ${place(say.claim)}.`;
      case 'neither': {
        const [gender, noun] = KIND[say.thing.kind];
        const [a, b] = say.others;
        return `${gender === 'f' ? 'ma' : 'mon'} ${noun} n’est *ni ${COLOR[a.color!][gender]} ni ${COLOR[b.color!][gender]}*. ${capital(it(say.thing))} va ${place(say.claim)}.`;
      }
      case 'same':
        return `${the(say.thing)} va au *même endroit* que ${the(say.other)}.`;
      case 'blot':
        return `${the(say.thing)} va ${place(say.claim).replace(PIECE[say.claim.piece][1], BLOT)}. ${USE[say.claim.piece]}`;
      case 'swap':
        return `${the(say.thing)} et ${the(say.other)} *échangent* leurs places.`;
      case 'move':
        return `*tout* ce qui est ${place(say.from)} va ${place(say.claim)}.`;
      case 'stay':
        return `${the(say.thing)} *reste* où ${it(say.thing)} est.`;
      case 'ps':
        return `P.-S. : *Ah non !* ${
          say.sort === 'place'
            ? `${capital(the(say.thing))} va *plutôt* ${place(say.claim)}.`
            : say.sort === 'none'
              ? `Je n’ai *plus* besoin ${ofThe(say.thing)}.`
              : `*Pas* ${le(KIND[say.other.kind][0], plain(say.other))}${plain(say.other)}, *mais* ${oneOf(say.thing)} !`
        }`;
      case 'chat':
        return CHAT[say.n % CHAT.length]!;
    }
  },
};
