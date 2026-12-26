import type { Claim, Piece } from './hotel-room';
import type { Color, Kind, PaintedKind, Size, Thing } from './hotel-things';
import type { Tongue } from './hotel-words';

type Noun = readonly ['m' | 'f', string];
const KIND: Readonly<Record<Kind, Noun>> = {
  cushion: ['m', 'cojín'],
  blanket: ['f', 'manta'],
  book: ['m', 'libro'],
  candle: ['f', 'vela'],
  cup: ['f', 'taza'],
  ball: ['f', 'pelota'],
  hat: ['m', 'sombrero'],
  umbrella: ['m', 'paraguas'],
  teddy: ['m', 'osito'],
  flower: ['f', 'flor'],
  lamp: ['f', 'lámpara'],
  clock: ['m', 'despertador'],
  apple: ['f', 'manzana'],
  cake: ['m', 'pastel'],
  guitar: ['f', 'guitarra'],
  broom: ['f', 'escoba'],
  key: ['f', 'llave'],
  spider: ['f', 'araña'],
};
const PIECE: Readonly<Record<Piece, Noun>> = {
  bed: ['f', 'cama'],
  table: ['f', 'mesa'],
  chair: ['f', 'silla'],
  chest: ['m', 'baúl'],
  tub: ['f', 'bañera'],
  wardrobe: ['m', 'armario'],
  shelf: ['m', 'estante'],
};
const ADJ: Readonly<Record<Color | Size, Readonly<Record<'m' | 'f', string>>>> = {
  red: { m: 'rojo', f: 'roja' },
  blue: { m: 'azul', f: 'azul' },
  green: { m: 'verde', f: 'verde' },
  yellow: { m: 'amarillo', f: 'amarilla' },
  big: { m: 'grande', f: 'grande' },
  small: { m: 'pequeño', f: 'pequeña' },
};
const EL = { m: 'el', f: 'la' } as const;
const DEL = { m: 'del', f: 'de la' } as const;
const PREP = { on: 'encima', under: 'debajo', in: 'dentro' } as const;

const NEED: Readonly<Partial<Record<Kind, string>>> = {
  cushion: 'Necesito algo blando para *apoyar la cabeza*.',
  blanket: 'Necesito algo que me dé *calor* en la cama.',
  book: 'Me gustaría tener algo para *leer*.',
  candle: 'De noche necesito algo que *dé luz*.',
  lamp: 'De noche necesito algo que *dé luz*.',
  cup: 'Necesito algo para *beber*.',
  ball: 'Me gustaría tener algo para *lanzar y atrapar*.',
  hat: 'Necesito algo para llevar *en la cabeza*.',
  umbrella: 'Necesito algo para no mojarme con la *lluvia*.',
  teddy: 'Me gustaría tener algo para *abrazar*.',
  flower: 'Me gustaría tener algo que *crece y florece*.',
  clock: 'Necesito algo que me *despierte* a tiempo.',
  apple: 'Me gustaría comer *fruta*.',
  cake: 'Quiero algo *dulce* para mi cumpleaños.',
  guitar: 'Me gustaría tener algo para *tocar música*.',
  broom: 'Necesito algo para *barrer* el suelo.',
  key: 'Necesito algo para *cerrar* la puerta.',
};
const MIND: Readonly<Partial<Record<Kind, string>>> = {
  spider: 'Me da miedo todo lo que tiene *ocho patas*.',
  clock: 'No puedo dormir si algo hace *tictac*.',
  flower: 'Estornudo cuando algo *florece*.',
  guitar: '¡Por la noche, *nada de música*!',
  cake: 'No puedo comer nada *dulce*.',
};
const CHAT = [
  'He venido en el tren de noche.',
  'Mi tía ronca como un oso.',
  'Ayer dormí en una maleta.',
  'Ya tengo 312 años.',
  'A mi hermano le da miedo la oscuridad.',
  'Hacía mucho viento encima del lago.',
  'Puedo atravesar las paredes.',
  'En casa vivo en una vieja torre del reloj.',
];
const PLURAL: Readonly<Record<PaintedKind, string>> = {
  cushion: 'cojines',
  blanket: 'mantas',
  book: 'libros',
  candle: 'velas',
  cup: 'tazas',
  ball: 'pelotas',
  hat: 'sombreros',
  umbrella: 'paraguas',
};

const words = ({ kind, size, color }: Thing) =>
  [color, size].flatMap((one) => (one ? [ADJ[one][KIND[kind][0]]] : [])).join(' ');
const plain = (thing: Thing) => [KIND[thing.kind][1], words(thing)].filter(Boolean).join(' ');
const the = (thing: Thing) => `${EL[KIND[thing.kind][0]]} *${plain(thing)}*`;
const oneOf = (thing: Thing) => `${EL[KIND[thing.kind][0]]} *${words(thing)}*`;
const place = (claim: Claim): string => {
  const [gender, noun] = PIECE[claim.piece];
  const of = `${DEL[gender]} ${noun}`;
  switch (claim.rel) {
    case 'beside':
      return `*al lado* ${of}`;
    case 'left':
      return `al lado ${of}, a la *izquierda*`;
    case 'right':
      return `al lado ${of}, a la *derecha*`;
    case 'between': {
      const [g, other] = PIECE[claim.other];
      return `*entre* ${EL[gender]} ${noun} y ${EL[g]} ${other}`;
    }
    default:
      return `*${PREP[claim.rel]}* ${of}`;
  }
};

export const spanish: Tongue = {
  name: (thing) => `${EL[KIND[thing.kind][0]]} ${plain(thing)}`,
  piece: (piece) => PIECE[piece][1],
  say(say) {
    switch (say.t) {
      case 'put':
        return [
          `${the(say.thing)} va ${place(say.claim)}.`,
          `por favor, pon ${the(say.thing)} ${place(say.claim)}.`,
          `me gustaría tener ${the(say.thing)} ${place(say.claim)}.`,
        ][say.way % 3]!;
      case 'notThis': {
        const [gender, noun] = KIND[say.thing.kind];
        return `${EL[gender]} ${noun} va ${place(say.claim)}, pero *no* ${oneOf(say.other)}.`;
      }
      case 'notThere': {
        const [gender, piece] = PIECE[say.piece];
        return `${the(say.thing)} *no* va ${PREP[say.not]} ${DEL[gender]} ${piece}, sino *${PREP[say.but]}*.`;
      }
      case 'about': {
        const [gender, noun] = KIND[say.thing.kind];
        return `mi ${noun} es *${ADJ[say.thing.color ?? say.thing.size!][gender]}*. Va ${place(say.claim)}.`;
      }
      case 'pair':
        return `${the(say.thing)} va ${place(say.claim)}, y ${oneOf(say.other)} va ${place(say.to)}.`;
      case 'need':
        return `${NEED[say.thing.kind]} Eso va ${place(say.claim)}.`;
      case 'allColor':
        return `*todo* lo que es *${ADJ[say.color].m}* va ${place(say.claim)}.`;
      case 'allKind': {
        const [gender] = KIND[say.kind];
        return `*${gender === 'f' ? 'todas* las' : 'todos* los'} *${PLURAL[say.kind]}* van ${place(say.claim)}.`;
      }
      case 'empty':
        return `no quiero *nada* ${place(say)}.`;
      case 'away':
        return `por favor, *llévate* ${the(say.thing)}.`;
      case 'mind':
        return `${MIND[say.thing.kind]} ¡Por favor, *llévate* eso!`;
      case 'if': {
        const [gender, piece] = PIECE[say.piece];
        return `¿hay ${gender === 'f' ? 'una' : 'un'} *${piece}* en la habitación? Entonces ${the(say.thing)} va ${place(say.claim)}. Si *no*, va ${place(say.other)}.`;
      }
      case 'rather':
        return `a mi hermano le gusta ${EL[KIND[say.other.kind][0]]} ${plain(say.other)}. Yo *prefiero* ${oneOf(say.thing)}. Va ${place(say.claim)}.`;
      case 'chat':
        return CHAT[say.n % CHAT.length]!;
    }
  },
};
