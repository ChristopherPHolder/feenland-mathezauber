import type { Locale } from '../../core/messages';

/**
 * The captions and button labels of the garden's "how to play" film. They are short on purpose:
 * the film shows the taps, the words only name the rule.
 */
const en = {
  demoLook: 'One stone has its number. The others are blank.',
  demoTap: 'Tap a blank stone.',
  demoType: 'Type its number, then OK.',
  demoRight: 'One stone to the right: 1 more.',
  demoDown: 'One stone down: 10 more.',
  demoReplay: 'Play the film again',
  demoPause: 'Pause the film',
};

export type GardenDemoKey = keyof typeof en;
type Text = Record<GardenDemoKey, string>;

const de: Text = {
  demoLook: 'Ein Stein hat seine Zahl. Die anderen sind leer.',
  demoTap: 'Tippe auf einen leeren Stein.',
  demoType: 'Tippe seine Zahl, dann OK.',
  demoRight: 'Ein Stein nach rechts: 1 mehr.',
  demoDown: 'Ein Stein nach unten: 10 mehr.',
  demoReplay: 'Film noch einmal ansehen',
  demoPause: 'Film anhalten',
};

const es: Text = {
  demoLook: 'Una piedra tiene su número. Las otras están vacías.',
  demoTap: 'Toca una piedra vacía.',
  demoType: 'Escribe su número y pulsa OK.',
  demoRight: 'Una piedra a la derecha: 1 más.',
  demoDown: 'Una piedra hacia abajo: 10 más.',
  demoReplay: 'Ver la película otra vez',
  demoPause: 'Pausar la película',
};

const fr: Text = {
  demoLook: 'Une pierre porte son nombre. Les autres sont vides.',
  demoTap: 'Touche une pierre vide.',
  demoType: 'Écris son nombre, puis OK.',
  demoRight: 'Une pierre à droite : 1 de plus.',
  demoDown: 'Une pierre vers le bas : 10 de plus.',
  demoReplay: 'Revoir le film',
  demoPause: 'Mettre le film en pause',
};

export const gardenDemoTranslations: Record<Locale, Text> = { en, de, es, fr };

export function gardenDemoText(locale: Locale, key: GardenDemoKey): string {
  return gardenDemoTranslations[locale][key];
}
