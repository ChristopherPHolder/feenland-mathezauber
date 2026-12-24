import { french } from '../../core/french';
import type { Locale } from '../../core/messages';

const en = {
  capFront: 'The engine is the front. Carriage 1 is right behind it.',
  capClue: 'What does this clue say?',
  capClose: '“Directly behind”: nobody in between.',
  capBetween: '“Between”: one on each side.',
  capNote: '“Not here!” Mark it with the pencil.',
  capLater: 'This clue doesn’t help yet. Take another one.',
  capSeat: 'Tap the animal, then its carriage.',
  capBag: 'Luggage goes on the roof.',
  capTag: 'Tap a sign, then a carriage.',
  capPlace: 'First place is right behind the engine.',
  capSum: 'A sign is the sum of its two crates.',
  capGap: 'Only one number is missing here.',
  capTry: 'Try a number in one crate.',
  capFollow: 'The other crates follow.',
  capSpare: 'Which clue does nobody need?',
  capCross: 'Everybody still sits like this. Cross it out!',
  capGo: 'All aboard! Off goes the train.',
  demoReplay: 'Play the film again',
  demoNext: 'Next picture',
  demoPause: 'Pause the film',
  summary:
    'The passengers say clues. Tap an animal on the platform, then its carriage. When everybody has a seat, tap “All aboard!”. If a clue is not kept yet, that passenger says it again.',
  summaryTags:
    'Everybody sits already. The clues say how tall or how heavy the animals are. Tap a sign on the platform, then the right carriage, and then “All aboard!”.',
  summarySquare:
    'Four crates stand in a square. The sign on each side shows the sum of the two crates beside it. Tap an empty place and type the number.',
  summarySpare:
    'Everybody sits as the clues say, but one clue is not needed. Tap that clue, then “Cross it out”.',
};
type Messages = { readonly [K in keyof typeof en]: string };
export type ExpressDemoKey = keyof typeof en;

export const expressDemoTranslations: Readonly<Record<Locale, Messages>> = {
  en,
  de: {
    capFront: 'Die Lok ist vorne. Wagen 1 ist gleich dahinter.',
    capClue: 'Was sagt dieser Hinweis?',
    capClose: '„Direkt hinter“: Niemand ist dazwischen.',
    capBetween: '„Zwischen“: auf jeder Seite einer.',
    capNote: '„Hier nicht!“ Merk es dir mit dem Stift.',
    capLater: 'Der Hinweis hilft noch nicht. Nimm einen anderen.',
    capSeat: 'Tippe auf das Tier, dann auf seinen Wagen.',
    capBag: 'Das Gepäck kommt aufs Dach.',
    capTag: 'Tippe auf ein Schild, dann auf einen Wagen.',
    capPlace: 'Platz 1 ist gleich hinter der Lok.',
    capSum: 'Ein Schild ist die Summe seiner zwei Kisten.',
    capGap: 'Hier fehlt nur eine Zahl.',
    capTry: 'Probier in einer Kiste eine Zahl aus.',
    capFollow: 'Die anderen Kisten folgen.',
    capSpare: 'Welchen Hinweis braucht niemand?',
    capCross: 'Alle sitzen trotzdem genau so. Streich ihn!',
    capGo: 'Abfahrt! Der Zug dampft los.',
    demoReplay: 'Film noch mal abspielen',
    demoNext: 'Nächstes Bild',
    demoPause: 'Film anhalten',
    summary:
      'Die Fahrgäste geben Hinweise. Tippe auf ein Tier am Bahnsteig, dann auf seinen Wagen. Wenn alle sitzen, tippe auf „Abfahrt!“. Stimmt ein Hinweis noch nicht, sagt dieser Fahrgast ihn noch einmal.',
    summaryTags:
      'Alle sitzen schon. Die Hinweise sagen, wie groß oder wie schwer die Tiere sind. Tippe auf ein Schild am Bahnsteig, dann auf den richtigen Wagen und zum Schluss auf „Abfahrt!“.',
    summarySquare:
      'Vier Kisten stehen im Quadrat. Auf dem Schild an jeder Seite steht die Summe der zwei Kisten daneben. Tippe auf einen leeren Platz und gib die Zahl ein.',
    summarySpare:
      'Alle sitzen so, wie die Hinweise es sagen, aber einen Hinweis braucht niemand. Tippe auf diesen Hinweis, dann auf „Streichen“.',
  },
  es: {
    capFront: 'La locomotora va delante. El vagón 1 va justo detrás.',
    capClue: '¿Qué dice esta pista?',
    capClose: '«Justo detrás»: no hay nadie entre los dos.',
    capBetween: '«Entre»: uno a cada lado.',
    capNote: '«¡Aquí no!» Márcalo con el lápiz.',
    capLater: 'Esta pista aún no ayuda. Toma otra.',
    capSeat: 'Toca el animal y luego su vagón.',
    capBag: 'El equipaje va en el techo.',
    capTag: 'Toca un letrero y luego un vagón.',
    capPlace: 'El primer puesto va justo detrás de la locomotora.',
    capSum: 'Un letrero es la suma de sus dos cajas.',
    capGap: 'Aquí solo falta un número.',
    capTry: 'Prueba un número en una caja.',
    capFollow: 'Las otras cajas salen solas.',
    capSpare: '¿Qué pista no hace falta?',
    capCross: 'Todos van sentados igual. ¡Táchala!',
    capGo: '¡Salida! El tren se va.',
    demoReplay: 'Ver otra vez la película',
    demoNext: 'Siguiente imagen',
    demoPause: 'Parar la película',
    summary:
      'Los pasajeros dan pistas. Toca un animal del andén y luego su vagón. Cuando todos tengan sitio, toca «¡Salida!». Si una pista aún no se cumple, ese pasajero la repite.',
    summaryTags:
      'Ya van todos sentados. Las pistas dicen cuánto miden o pesan los animales. Toca un letrero del andén, luego el vagón correcto y al final «¡Salida!».',
    summarySquare:
      'Hay cuatro cajas en cuadrado. El letrero de cada lado dice cuánto suman las dos cajas de al lado. Toca un hueco y escribe el número.',
    summarySpare:
      'Todos van como dicen las pistas, pero hay una que sobra. Toca esa pista y luego «Tachar».',
  },
  fr: french({
    capFront: 'La locomotive est devant. Le wagon 1 est juste derrière.',
    capClue: 'Que dit cet indice ?',
    capClose: '« Juste derrière » : personne entre les deux.',
    capBetween: '« Entre » : un de chaque côté.',
    capNote: '« Pas ici ! » Marque-le avec le crayon.',
    capLater: 'Cet indice n’aide pas encore. Prends-en un autre.',
    capSeat: 'Touche l’animal, puis son wagon.',
    capBag: 'Le bagage va sur le toit.',
    capTag: 'Touche une pancarte, puis un wagon.',
    capPlace: 'La première place est juste derrière la locomotive.',
    capSum: 'Une pancarte est la somme de ses deux caisses.',
    capGap: 'Ici, il ne manque qu’un nombre.',
    capTry: 'Essaie un nombre dans une caisse.',
    capFollow: 'Les autres caisses suivent.',
    capSpare: 'De quel indice n’a-t-on pas besoin ?',
    capCross: 'Tout le monde reste assis pareil. Barre-le !',
    capGo: 'Départ ! Le train s’en va.',
    demoReplay: 'Revoir le film',
    demoNext: 'Image suivante',
    demoPause: 'Arrêter le film',
    summary:
      'Les passagers donnent des indices. Touche un animal sur le quai, puis son wagon. Quand tout le monde est assis, touche « Départ ! ». Si un indice n’est pas encore respecté, ce passager le redit.',
    summaryTags:
      'Tout le monde est assis. Les indices disent la taille ou le poids des animaux. Touche une pancarte sur le quai, puis le bon wagon, et enfin « Départ ! ».',
    summarySquare:
      'Quatre caisses forment un carré. La pancarte de chaque côté montre la somme des deux caisses voisines. Touche une place vide et tape le nombre.',
    summarySpare:
      'Tout le monde est assis comme le disent les indices, mais un indice est en trop. Touche cet indice, puis « Barrer ».',
  }),
};

export const expressDemoText = (locale: Locale, key: ExpressDemoKey): string =>
  expressDemoTranslations[locale][key];
