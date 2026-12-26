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
  capAsk: 'Which question fits the sum?',
  capTimes: '4 times as many!',
  capRest: 'Some are left over!',
  capMissing: 'Ask for the missing number!',
  capOrder: 'What comes first?',
  capNext: 'And what comes next?',
  capThen: 'And then some more come!',
  summaryAsk:
    'The puppets show two amounts, and a sum hangs between them. Tap the question the sum answers, then type the answer.',
  summarySum:
    'The puppets act out a story. Tap the sum that fits, then type the answer. The puppets play the ending.',
  summaryOrder:
    'The sentences of the story are mixed up. Tap them in the right order, and the puppets act each one. Then find the sum and the answer.',
  summaryGap:
    'A number is missing in the story. Tap the picture with the question mark, ask for the number, then find the sum and the answer.',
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
    capAsk: 'Welche Frage passt zur Rechnung?',
    capTimes: '4-mal so viele!',
    capRest: 'Da bleiben welche übrig!',
    capMissing: 'Frag nach der fehlenden Zahl!',
    capOrder: 'Was kommt zuerst?',
    capNext: 'Und was kommt dann?',
    capThen: 'Und dann kommen noch welche!',
    summaryAsk:
      'Die Puppen zeigen zwei Mengen, und dazwischen hängt eine Rechnung. Tippe auf die Frage, zu der die Rechnung passt, und tippe die Antwort ein.',
    summarySum:
      'Die Puppen spielen eine Geschichte. Tippe auf die passende Rechnung und tippe die Antwort ein. Die Puppen spielen das Ende.',
    summaryOrder:
      'Die Sätze der Geschichte sind durcheinander. Tippe sie in der richtigen Reihenfolge an, die Puppen spielen jeden davon. Dann findest du die Rechnung und die Antwort.',
    summaryGap:
      'In der Geschichte fehlt eine Zahl. Tippe auf das Bild mit dem Fragezeichen und frag nach der Zahl. Dann findest du die Rechnung und die Antwort.',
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
    capAsk: '¿Qué pregunta encaja?',
    capTimes: '¡4 veces más!',
    capRest: '¡Sobran algunas!',
    capMissing: '¡Pregunta por el número que falta!',
    capOrder: '¿Qué va primero?',
    capNext: '¿Y qué viene después?',
    capThen: '¡Y luego llegan más!',
    summaryAsk:
      'Los títeres muestran dos cantidades y entre ellas cuelga una cuenta. Toca la pregunta que responde la cuenta y escribe la respuesta.',
    summarySum:
      'Los títeres representan un cuento. Toca la cuenta que encaja y escribe la respuesta. Los títeres hacen el final.',
    summaryOrder:
      'Las frases del cuento están revueltas. Tócalas en el orden correcto y los títeres representan cada una. Luego busca la cuenta y la respuesta.',
    summaryGap:
      'En el cuento falta un número. Toca el dibujo con el signo de interrogación, pregunta por el número y luego busca la cuenta y la respuesta.',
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
    capAsk: 'Quelle question convient ?',
    capTimes: '4 fois plus !',
    capRest: 'Il en reste !',
    capMissing: 'Demande le nombre qui manque !',
    capOrder: 'Par quoi commencer ?',
    capNext: 'Et ensuite ?',
    capThen: 'Puis il en arrive encore !',
    summaryAsk:
      'Les marionnettes montrent deux quantités, et un calcul est accroché au milieu. Touche la question à laquelle il répond, puis écris la réponse.',
    summarySum:
      'Les marionnettes jouent une histoire. Touche le bon calcul, puis écris la réponse. Les marionnettes jouent la fin.',
    summaryOrder:
      'Les phrases de l’histoire sont mélangées. Touche-les dans le bon ordre, et les marionnettes jouent chacune d’elles. Trouve ensuite le calcul et la réponse.',
    summaryGap:
      'Il manque un nombre dans l’histoire. Touche l’image avec le point d’interrogation, demande le nombre, puis trouve le calcul et la réponse.',
  }),
};

export const theatreDemoText = (locale: Locale, key: TheatreDemoKey): string =>
  theatreDemoTranslations[locale][key];
