import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { seeded } from '../../core/random';
import type { Claim, ClaimRel, Piece } from './hotel-room';
import { hotelStages, lettersOf } from './hotel-stages';
import { COLORS, type Color, KINDS, type Thing } from './hotel-things';
import type { Say } from './hotel-wishes';
import { nameOf, plainText, sentenceOf } from './hotel-words';

const ball = (color: Color): Thing => ({ kind: 'ball', color });
const on = (rel: ClaimRel, piece: Piece, other?: Piece) => ({ rel, piece, other }) as Claim;
/** One line of every kind. */
const SAYS: readonly Say[] = [
  { t: 'put', thing: { kind: 'teddy' }, claim: on('on', 'bed'), way: 0 },
  {
    t: 'put',
    thing: { kind: 'cup', size: 'small' },
    claim: on('between', 'table', 'chair'),
    way: 1,
  },
  { t: 'put', thing: { kind: 'lamp' }, claim: on('left', 'bed'), way: 2 },
  { t: 'notThis', thing: ball('red'), other: ball('blue'), claim: on('under', 'table') },
  { t: 'notThere', thing: { kind: 'hat' }, piece: 'chair', not: 'on', but: 'under' },
  { t: 'about', thing: ball('red'), claim: on('in', 'chest') },
  {
    t: 'pair',
    thing: ball('red'),
    claim: on('on', 'bed'),
    other: ball('blue'),
    to: on('in', 'tub'),
  },
  { t: 'need', thing: { kind: 'book' }, claim: on('on', 'shelf') },
  { t: 'allColor', color: 'red', claim: on('in', 'wardrobe') },
  { t: 'allKind', kind: 'cup', claim: on('on', 'table') },
  { t: 'empty', rel: 'under', piece: 'bed' },
  { t: 'away', thing: { kind: 'spider' } },
  { t: 'mind', thing: { kind: 'clock' } },
  {
    t: 'if',
    piece: 'tub',
    thing: { kind: 'umbrella' },
    claim: on('in', 'tub'),
    other: on('beside', 'bed'),
  },
  { t: 'rather', thing: ball('green'), other: ball('yellow'), claim: on('on', 'bed') },
];
/** What every line has to sound like. Somebody who speaks the language has to read a change here. */
const SOUNDS: Readonly<Record<Locale, readonly string[]>> = {
  en: [
    'The teddy goes on the bed.',
    'Please put the small cup between the table and the chair.',
    'I would like to have the lamp next to the bed, on the left.',
    'The ball goes under the table, but not the blue one.',
    'The hat does not go on the chair, but under it.',
    'My ball is red. It goes in the chest.',
    'The red ball goes on the bed, and the blue one goes in the bathtub.',
    'I would like something to read. It goes on the shelf.',
    'Everything red goes in the wardrobe.',
    'All the cups go on the table.',
    'There must be nothing under the bed.',
    'Please take the spider away.',
    'I cannot sleep when something ticks. Please take it away!',
    'Is there a bathtub in the room? Then the umbrella goes in the bathtub. If not, it goes next to the bed.',
    'My brother likes the yellow ball. I like the green one better. It goes on the bed.',
  ],
  de: [
    'Der Teddy kommt auf das Bett.',
    'Bring die kleine Tasse bitte zwischen den Tisch und den Stuhl.',
    'Ich hätte gern die Lampe links neben dem Bett.',
    'Der Ball kommt unter den Tisch, aber nicht der blaue.',
    'Der Hut kommt nicht auf den Stuhl, sondern darunter.',
    'Mein Ball ist rot. Er kommt in die Truhe.',
    'Der rote Ball kommt auf das Bett, und der blaue kommt in die Badewanne.',
    'Ich hätte gern etwas zum Lesen. Das kommt auf das Regal.',
    'Alles, was rot ist, kommt in den Schrank.',
    'Alle Tassen kommen auf den Tisch.',
    'Unter dem Bett soll nichts sein.',
    'Bitte bring die Spinne weg.',
    'Ich kann nicht schlafen, wenn etwas tickt. Bitte bring das weg!',
    'Gibt es im Zimmer eine Badewanne? Dann kommt der Schirm in die Badewanne. Wenn nicht, kommt er neben das Bett.',
    'Mein Bruder mag den gelben Ball. Ich mag lieber den grünen. Er kommt auf das Bett.',
  ],
  es: [
    'El osito va encima de la cama.',
    'Por favor, pon la taza pequeña entre la mesa y la silla.',
    'Me gustaría tener la lámpara al lado de la cama, a la izquierda.',
    'La pelota va debajo de la mesa, pero no la azul.',
    'El sombrero no va encima de la silla, sino debajo.',
    'Mi pelota es roja. Va dentro del baúl.',
    'La pelota roja va encima de la cama, y la azul va dentro de la bañera.',
    'Me gustaría tener algo para leer. Eso va encima del estante.',
    'Todo lo que es rojo va dentro del armario.',
    'Todas las tazas van encima de la mesa.',
    'No quiero nada debajo de la cama.',
    'Por favor, llévate la araña.',
    'No puedo dormir si algo hace tictac. ¡Por favor, llévate eso!',
    '¿Hay una bañera en la habitación? Entonces el paraguas va dentro de la bañera. Si no, va al lado de la cama.',
    'A mi hermano le gusta la pelota amarilla. Yo prefiero la verde. Va encima de la cama.',
  ],
  fr: [
    'Le nounours va sur le lit.',
    'Mets la petite tasse entre la table et la chaise, s’il te plaît.',
    'J’aimerais avoir la lampe à côté du lit, à gauche.',
    'Le ballon va sous la table, mais pas le bleu.',
    'Le chapeau ne va pas sur la chaise, mais dessous.',
    'Mon ballon est rouge. Il va dans le coffre.',
    'Le ballon rouge va sur le lit, et le bleu va dans la baignoire.',
    'J’aimerais avoir quelque chose à lire. Ça va sur l’étagère.',
    'Tout ce qui est rouge va dans l’armoire.',
    'Toutes les tasses vont sur la table.',
    'Je ne veux rien sous le lit.',
    'Enlève l’araignée, s’il te plaît.',
    'Je ne peux pas dormir si quelque chose fait tic-tac. Enlève ça, s’il te plaît !',
    'Y a-t-il une baignoire dans la chambre ? Alors le parapluie va dans la baignoire. Sinon, il va à côté du lit.',
    'Mon frère aime le ballon jaune. Moi, je préfère le vert. Il va sur le lit.',
  ],
};
const LOCALES = Object.keys(SOUNDS) as Locale[];

describe('the letters of The Ghost Hotel', () => {
  it.each(LOCALES)('%s: say what they mean', (locale) => {
    expect(SAYS.map((say) => plainText(sentenceOf(locale, say)))).toEqual(SOUNDS[locale]);
  });

  it.each(LOCALES)('%s: are clean sentences on every level, with words that matter', (locale) => {
    for (const stage of hotelStages)
      for (let seed = 1; seed < 20; seed++)
        for (const { lines } of lettersOf(stage, seeded(seed)))
          for (const say of lines) {
            const words = sentenceOf(locale, say);
            const text = plainText(words);
            expect(text).toMatch(/^[¿¡]?\p{Lu}.*[.!?]$/u);
            expect(text).not.toMatch(/\*|undefined|\{|\}| {2}| [,.]/);
            // Chat has nothing to underline; that is the point of it.
            expect(
              words.some(({ key }) => key),
              text,
            ).toBe(say.t !== 'chat');
          }
  });

  it.each(LOCALES)('%s: have a name of its own for every thing', (locale) => {
    const things: Thing[] = KINDS.flatMap((kind) => [
      { kind },
      ...COLORS.map((color) => ({ kind, color })),
      { kind, size: 'big' as const },
      { kind, size: 'small' as const },
    ]);
    const names = things.map((thing) => nameOf(locale, thing));
    expect(new Set(names).size).toBe(names.length);
  });
});
