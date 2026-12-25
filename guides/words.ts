import type { GuideLocale } from './pages';

/** The words around a guide's text: header, buttons, worksheet, footer. */
export interface GuideWords {
  readonly name: string;
  readonly skip: string;
  readonly guides: string;
  readonly play: string;
  readonly playGame: (game: string) => string;
  readonly free: string;
  readonly languages: string;
  readonly path: string;
  readonly sheet: string;
  readonly sheetHelp: string;
  readonly level: string;
  readonly fresh: string;
  readonly print: string;
  readonly withAnswers: string;
  readonly answers: string;
  readonly pupil: string;
  readonly date: string;
  readonly more: string;
  readonly updated: string;
  readonly privacy: string;
  readonly footer: string;
  readonly pictureAlt: (game: string) => string;
}

export const GUIDE_WORDS: Readonly<Record<GuideLocale, GuideWords>> = {
  de: {
    name: 'Deutsch',
    skip: 'Zum Inhalt',
    guides: 'Alle Themen',
    play: 'Jetzt spielen',
    playGame: (game) => `„${game}“ spielen`,
    free: 'Kostenlos, ohne Werbung und ohne Anmeldung. Läuft im Browser auf Tablet, Handy und Computer.',
    languages: 'Sprache',
    path: 'Du bist hier',
    sheet: 'Arbeitsblatt zum Ausdrucken',
    sheetHelp:
      'Stufe wählen, drucken, fertig. Jeder Klick auf „Neue Aufgaben“ macht ein neues Blatt. Als PDF speichern geht im Druckfenster.',
    level: 'Stufe',
    fresh: 'Neue Aufgaben',
    print: 'Drucken oder als PDF',
    withAnswers: 'mit Lösungen',
    answers: 'Lösungen',
    pupil: 'Name',
    date: 'Datum',
    more: 'Mehr zum Üben',
    updated: 'Stand',
    privacy: 'Datenschutz',
    footer: 'Scoluna: kostenlose Mathespiele für Kinder, ohne Werbung.',
    pictureAlt: (game) => `Bild aus dem Mathespiel „${game}“`,
  },
  en: {
    name: 'English',
    skip: 'Skip to content',
    guides: 'All topics',
    play: 'Play now',
    playGame: (game) => `Play ${game}`,
    free: 'Free, no adverts, no sign-up. Runs in the browser on a tablet, phone or computer.',
    languages: 'Language',
    path: 'You are here',
    sheet: 'Printable worksheet',
    sheetHelp:
      'Choose a level and print. “New questions” makes a fresh sheet every time. To save a PDF, choose it in the print window.',
    level: 'Level',
    fresh: 'New questions',
    print: 'Print or save as PDF',
    withAnswers: 'with answers',
    answers: 'Answers',
    pupil: 'Name',
    date: 'Date',
    more: 'More to practise',
    updated: 'Updated',
    privacy: 'Privacy',
    footer: 'Scoluna: free maths games for children, no adverts.',
    pictureAlt: (game) => `A picture from the maths game ${game}`,
  },
  fr: {
    name: 'Français',
    skip: 'Aller au contenu',
    guides: 'Tous les thèmes',
    play: 'Jouer',
    playGame: (game) => `Jouer : ${game}`,
    free: 'Gratuit, sans publicité et sans inscription. Dans le navigateur, sur tablette, téléphone ou ordinateur.',
    languages: 'Langue',
    path: 'Vous êtes ici',
    sheet: 'Fiche à imprimer',
    sheetHelp:
      'Choisissez un niveau et imprimez. « Nouveaux exercices » crée une nouvelle fiche à chaque clic. Pour un PDF, choisissez-le dans la fenêtre d’impression.',
    level: 'Niveau',
    fresh: 'Nouveaux exercices',
    print: 'Imprimer ou enregistrer en PDF',
    withAnswers: 'avec les réponses',
    answers: 'Réponses',
    pupil: 'Prénom',
    date: 'Date',
    more: 'Pour continuer',
    updated: 'Mis à jour',
    privacy: 'Confidentialité',
    footer: 'Scoluna : des jeux de maths gratuits pour les enfants, sans publicité.',
    pictureAlt: (game) => `Image du jeu de maths « ${game} »`,
  },
  es: {
    name: 'Español',
    skip: 'Ir al contenido',
    guides: 'Todos los temas',
    play: 'Jugar ahora',
    playGame: (game) => `Jugar a «${game}»`,
    free: 'Gratis, sin anuncios y sin registro. Funciona en el navegador, en tableta, móvil u ordenador.',
    languages: 'Idioma',
    path: 'Estás aquí',
    sheet: 'Ficha para imprimir',
    sheetHelp:
      'Elige un nivel e imprime. «Nuevos ejercicios» crea una ficha distinta cada vez. Para guardar un PDF, elígelo en la ventana de impresión.',
    level: 'Nivel',
    fresh: 'Nuevos ejercicios',
    print: 'Imprimir o guardar en PDF',
    withAnswers: 'con soluciones',
    answers: 'Soluciones',
    pupil: 'Nombre',
    date: 'Fecha',
    more: 'Para seguir practicando',
    updated: 'Actualizado',
    privacy: 'Privacidad',
    footer: 'Scoluna: juegos de matemáticas gratis para niños, sin anuncios.',
    pictureAlt: (game) => `Imagen del juego de matemáticas «${game}»`,
  },
};
