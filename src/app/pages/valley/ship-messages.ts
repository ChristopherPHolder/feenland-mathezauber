import { french } from '../../core/french';
import type { Locale } from '../../core/messages';

const en = {
  label: 'The flying ship',
  progress: 'The flying ship: {n} of {total} pieces',
  title: 'We are building a flying ship!',
  to: 'It sails to:',
  who: 'Somebody already lives there …',
  help: 'Every new level star brings one piece.',
  play: 'Win stars',
  done: 'The ship is finished!',
  sail: 'Set sail!',
  off: 'All aboard! Here we go!',
  welcome: 'Hello, new land!',
  plant: 'Plant something here and see who moves in.',
  start: 'Look around',
  lands: 'Your lands',
  go: 'Go to: {land}',
  here: 'You are here: {land}',
  waiting: 'Somebody is waiting there.',
  all: 'You have found every land!',
} as const satisfies Record<string, string>;
export type ShipMessageKey = keyof typeof en;
type Messages = Record<ShipMessageKey, string>;

export const shipTranslations: Record<Locale, Messages> = {
  en,
  de: {
    label: 'Das fliegende Schiff',
    progress: 'Das fliegende Schiff: {n} von {total} Teilen',
    title: 'Wir bauen ein fliegendes Schiff!',
    to: 'Es fliegt nach:',
    who: 'Dort wohnt schon jemand …',
    help: 'Jeder neue Level-Stern bringt ein Teil.',
    play: 'Sterne holen',
    done: 'Das Schiff ist fertig!',
    sail: 'Leinen los!',
    off: 'Alle an Bord! Los geht’s!',
    welcome: 'Hallo, neues Land!',
    plant: 'Pflanze hier etwas und schau, wer einzieht.',
    start: 'Umschauen',
    lands: 'Deine Länder',
    go: 'Hin zu: {land}',
    here: 'Du bist hier: {land}',
    waiting: 'Dort wartet jemand.',
    all: 'Du hast alle Länder entdeckt!',
  },
  es: {
    label: 'El barco volador',
    progress: 'El barco volador: {n} de {total} piezas',
    title: '¡Construimos un barco volador!',
    to: 'Vuela a:',
    who: 'Allí ya vive alguien…',
    help: 'Cada estrella de nivel nueva trae una pieza.',
    play: 'Ganar estrellas',
    done: '¡El barco está listo!',
    sail: '¡A volar!',
    off: '¡Todos a bordo! ¡Allá vamos!',
    welcome: '¡Hola, tierra nueva!',
    plant: 'Planta algo aquí y mira quién viene a vivir.',
    start: 'Mirar',
    lands: 'Tus tierras',
    go: 'Ir a: {land}',
    here: 'Estás aquí: {land}',
    waiting: 'Alguien te espera allí.',
    all: '¡Has descubierto todas las tierras!',
  },
  fr: french({
    label: 'Le bateau volant',
    progress: 'Le bateau volant : {n} pièces sur {total}',
    title: 'Nous construisons un bateau volant !',
    to: 'Il vole vers :',
    who: 'Quelqu’un habite déjà là-bas…',
    help: 'Chaque nouvelle étoile de niveau apporte une pièce.',
    play: 'Gagner des étoiles',
    done: 'Le bateau est prêt !',
    sail: 'On s’envole !',
    off: 'Tout le monde à bord ! C’est parti !',
    welcome: 'Bonjour, nouveau pays !',
    plant: 'Plante quelque chose ici et vois qui s’installe.',
    start: 'Regarder',
    lands: 'Tes pays',
    go: 'Aller à : {land}',
    here: 'Tu es ici : {land}',
    waiting: 'Quelqu’un t’attend là-bas.',
    all: 'Tu as découvert tous les pays !',
  }),
};

export function shipText(
  locale: Locale,
  key: ShipMessageKey,
  values: Record<string, string | number> = {},
): string {
  return shipTranslations[locale][key].replace(/\{(\w+)\}/g, (_, name: string) =>
    String(values[name] ?? ''),
  );
}
