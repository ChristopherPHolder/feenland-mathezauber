import { french } from '../../core/french';
import { Locale } from '../../core/messages';

const en = {
  capWatch: 'Watch the story.',
  capPlan: 'What happens?',
  capSum: 'Which sum fits?',
  capAnswer: 'How many?',
  capEnd: 'The puppets play the ending!',
  capMake: 'Which story fits the sum?',
  demoReplay: 'Play the film again',
  demoNext: 'Next picture',
  demoPause: 'Pause the film',
  summary:
    'The puppets act out a story. Tap the picture that shows what happens, tap the sum that fits, then type the answer. The puppets play the ending.',
  summaryMake:
    'You see a sum. Tap the story that fits it. The puppets act it out, then you type the answer.',
};
type Messages = { readonly [K in keyof typeof en]: string };
export type TheatreDemoKey = keyof typeof en;

export const theatreDemoTranslations: Readonly<Record<Locale, Messages>> = {
  en,
  de: {
    capWatch: 'Schau dir die Geschichte an.',
    capPlan: 'Was passiert?',
    capSum: 'Welche Rechnung passt?',
    capAnswer: 'Wie viele sind es?',
    capEnd: 'Die Puppen spielen das Ende!',
    capMake: 'Welche Geschichte passt?',
    demoReplay: 'Film noch mal abspielen',
    demoNext: 'Nächstes Bild',
    demoPause: 'Film anhalten',
    summary:
      'Die Puppen spielen eine Geschichte. Tippe auf das Bild, das zeigt, was passiert, dann auf die passende Rechnung, und tippe die Antwort ein. Die Puppen spielen das Ende.',
    summaryMake:
      'Du siehst eine Rechnung. Tippe auf die Geschichte, die passt. Die Puppen spielen sie, dann tippst du die Antwort ein.',
  },
  es: {
    capWatch: 'Mira el cuento.',
    capPlan: '¿Qué pasa?',
    capSum: '¿Qué cuenta encaja?',
    capAnswer: '¿Cuántos son?',
    capEnd: '¡Los títeres hacen el final!',
    capMake: '¿Qué cuento encaja?',
    demoReplay: 'Ver otra vez la película',
    demoNext: 'Siguiente imagen',
    demoPause: 'Parar la película',
    summary:
      'Los títeres representan un cuento. Toca el dibujo que muestra lo que pasa, toca la cuenta que encaja y escribe la respuesta. Los títeres hacen el final.',
    summaryMake:
      'Ves una cuenta. Toca el cuento que encaja con ella. Los títeres lo representan y tú escribes la respuesta.',
  },
  fr: french({
    capWatch: 'Regarde l’histoire.',
    capPlan: 'Que se passe-t-il ?',
    capSum: 'Quel calcul convient ?',
    capAnswer: 'Combien ?',
    capEnd: 'Les marionnettes jouent la fin !',
    capMake: 'Quelle histoire convient ?',
    demoReplay: 'Revoir le film',
    demoNext: 'Image suivante',
    demoPause: 'Arrêter le film',
    summary:
      'Les marionnettes jouent une histoire. Touche l’image qui montre ce qui se passe, touche le bon calcul, puis écris la réponse. Les marionnettes jouent la fin.',
    summaryMake:
      'Tu vois un calcul. Touche l’histoire qui va avec. Les marionnettes la jouent, puis tu écris la réponse.',
  }),
};

export const theatreDemoText = (locale: Locale, key: TheatreDemoKey): string =>
  theatreDemoTranslations[locale][key];
