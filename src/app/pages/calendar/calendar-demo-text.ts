import { french } from '../../core/french';
import type { Locale } from '../../core/messages';

const en = {
  capAsk: 'A visitor wants to know something.',
  capWrong: 'The wrong door? Something funny jumps out.',
  capSteps: 'Start on today. Every step is one day.',
  capWeek: '7 days are once round the week. Then go on counting.',
  capRows: 'Read the windows row by row, like a book.',
  capCount: 'Count the windows from the first one.',
  capThree: 'Three windows belong to each season.',
  capFists: 'Count the months on your fists. A bump is long, a dip is short.',
  capDoor: 'One door on is 1 more. One row down is 7 more.',
  capUp: 'Go straight up. The weekday stands on top.',
  capColumn: 'Go down the column. Count only its doors.',
  capSleeps: 'Every step is one night.',
  capOver: 'The month ends. Just go on into the next one.',
  capFake: 'One of these days does not exist!',
  capCard: 'Tap your answer.',
  capTap: 'Tap the door!',
  capOpen: 'Right! Something new for your house.',
  demoReplay: 'Play the film again',
  demoNext: 'Next picture',
  demoPause: 'Pause the film',
  summaryDoors:
    'A visitor asks Tilo a question. You tap the door that answers it. Behind the right door is something new for your house. Behind a wrong door is something funny, and you try again.',
  summaryCards:
    'A visitor asks Tilo a question. You tap the card with the answer, and a door opens with something new for your house.',
};
type Messages = { readonly [K in keyof typeof en]: string };
export type CalendarDemoKey = keyof typeof en;

export const calendarDemoTranslations: Readonly<Record<Locale, Messages>> = {
  en,
  de: {
    capAsk: 'Ein Besuch möchte etwas wissen.',
    capWrong: 'Falsche Tür? Da springt etwas Lustiges heraus.',
    capSteps: 'Fang bei heute an. Jeder Schritt ist ein Tag.',
    capWeek: '7 Tage sind einmal rund um die Woche. Dann zähl weiter.',
    capRows: 'Lies die Fenster Reihe für Reihe, wie ein Buch.',
    capCount: 'Zähl die Fenster vom ersten an.',
    capThree: 'Zu jeder Jahreszeit gehören drei Fenster.',
    capFists: 'Zähl die Monate an deinen Fäusten. Knöchel ist lang, Mulde ist kurz.',
    capDoor: 'Eine Tür weiter ist 1 mehr. Eine Reihe tiefer sind es 7 mehr.',
    capUp: 'Geh gerade hinauf. Ganz oben steht der Wochentag.',
    capColumn: 'Geh die Spalte hinunter. Zähl nur ihre Türen.',
    capSleeps: 'Jeder Schritt ist eine Nacht.',
    capOver: 'Der Monat ist aus. Geh einfach in den nächsten weiter.',
    capFake: 'Einen von diesen Tagen gibt es gar nicht!',
    capCard: 'Tippe auf deine Antwort.',
    capTap: 'Tippe auf die Tür!',
    capOpen: 'Richtig! Etwas Neues für dein Haus.',
    demoReplay: 'Film noch mal abspielen',
    demoNext: 'Nächstes Bild',
    demoPause: 'Film anhalten',
    summaryDoors:
      'Ein Besuch stellt Tilo eine Frage. Du tippst auf die Tür, die dazu passt. Hinter der richtigen Tür ist etwas Neues für dein Haus. Hinter einer falschen ist etwas Lustiges, und du versuchst es noch mal.',
    summaryCards:
      'Ein Besuch stellt Tilo eine Frage. Du tippst auf die Karte mit der Antwort, und eine Tür geht auf mit etwas Neuem für dein Haus.',
  },
  es: {
    capAsk: 'Una visita quiere saber algo.',
    capWrong: '¿Puerta equivocada? Sale algo divertido.',
    capSteps: 'Empieza en hoy. Cada paso es un día.',
    capWeek: '7 días son una vuelta a la semana. Luego sigue contando.',
    capRows: 'Lee las ventanas fila por fila, como un libro.',
    capCount: 'Cuenta las ventanas desde la primera.',
    capThree: 'Cada estación tiene tres ventanas.',
    capFists: 'Cuenta los meses con los puños. Nudillo es largo, hueco es corto.',
    capDoor: 'Una puerta más es 1 más. Una fila más abajo son 7 más.',
    capUp: 'Sube en línea recta. Arriba está el día de la semana.',
    capColumn: 'Baja por la columna. Cuenta solo sus puertas.',
    capSleeps: 'Cada paso es una noche.',
    capOver: 'El mes se acaba. Sigue contando en el siguiente.',
    capFake: '¡Uno de estos días no existe!',
    capCard: 'Toca tu respuesta.',
    capTap: '¡Toca la puerta!',
    capOpen: '¡Bien! Algo nuevo para tu casa.',
    demoReplay: 'Ver la película otra vez',
    demoNext: 'Imagen siguiente',
    demoPause: 'Parar la película',
    summaryDoors:
      'Una visita le hace una pregunta a Tilo. Tú tocas la puerta que es la respuesta. Detrás de la puerta correcta hay algo nuevo para tu casa. Detrás de otra hay algo divertido, y lo intentas de nuevo.',
    summaryCards:
      'Una visita le hace una pregunta a Tilo. Tú tocas la tarjeta con la respuesta, y se abre una puerta con algo nuevo para tu casa.',
  },
  fr: french({
    capAsk: 'Un visiteur veut savoir quelque chose.',
    capWrong: 'Mauvaise porte ? Une surprise rigolote en sort.',
    capSteps: 'Commence par aujourd’hui. Chaque pas est un jour.',
    capWeek: '7 jours font un tour de la semaine. Ensuite, continue à compter.',
    capRows: 'Lis les fenêtres ligne par ligne, comme un livre.',
    capCount: 'Compte les fenêtres depuis la première.',
    capThree: 'Chaque saison a trois fenêtres.',
    capFists: 'Compte les mois sur tes poings. Une bosse est longue, un creux est court.',
    capDoor: 'Une porte plus loin, c’est 1 de plus. Une ligne plus bas, c’est 7 de plus.',
    capUp: 'Monte tout droit. Le jour de la semaine est en haut.',
    capColumn: 'Descends la colonne. Compte seulement ses portes.',
    capSleeps: 'Chaque pas est une nuit.',
    capOver: 'Le mois est fini. Continue dans le mois suivant.',
    capFake: 'Un de ces jours n’existe pas !',
    capCard: 'Touche ta réponse.',
    capTap: 'Touche la porte !',
    capOpen: 'Oui ! Quelque chose de nouveau pour ta maison.',
    demoReplay: 'Revoir le film',
    demoNext: 'Image suivante',
    demoPause: 'Arrêter le film',
    summaryDoors:
      'Un visiteur pose une question à Tilo. Tu touches la porte qui est la réponse. Derrière la bonne porte, il y a quelque chose de nouveau pour ta maison. Derrière une autre, il y a quelque chose de drôle, et tu essaies encore.',
    summaryCards:
      'Un visiteur pose une question à Tilo. Tu touches la carte avec la réponse, et une porte s’ouvre avec quelque chose de nouveau pour ta maison.',
  }),
};

export const calendarDemoText = (locale: Locale, key: CalendarDemoKey): string =>
  calendarDemoTranslations[locale][key];
