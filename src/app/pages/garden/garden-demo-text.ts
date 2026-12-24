import type { Locale } from '../../core/messages';
import { french } from '../../core/french';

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
  wayLook: 'Momo starts on a stone. The arrows show her way.',
  wayRight: 'One stone to the right.',
  wayDown: 'Then one stone down.',
  wayType: 'Where does she land? Type the number.',
  wayRule: '→ is 1 more. ↓ is 10 more.',
  findLook: 'Momo names a number. Where is its stone?',
  findPoke: 'A wrong stone shows its number.',
  findRule: 'Tens are the row, ones the stone in the row.',
  familyLook: 'Momo wants every number with {n} ones.',
  familyTap: 'Tap each stone that fits.',
  familyRule: 'Now the whole family glows!',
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
  wayLook: 'Momo startet auf einem Stein. Die Pfeile zeigen ihren Weg.',
  wayRight: 'Ein Stein nach rechts.',
  wayDown: 'Dann ein Stein nach unten.',
  wayType: 'Wo landet sie? Tippe die Zahl.',
  wayRule: '→ ist 1 mehr. ↓ ist 10 mehr.',
  findLook: 'Momo nennt eine Zahl. Wo ist ihr Stein?',
  findPoke: 'Ein falscher Stein zeigt seine Zahl.',
  findRule: 'Die Zehner zeigen die Zeile, die Einer den Stein in der Zeile.',
  familyLook: 'Momo möchte alle Zahlen mit {n} Einern.',
  familyTap: 'Tippe auf jeden Stein, der passt.',
  familyRule: 'Jetzt leuchtet die ganze Familie!',
  demoReplay: 'Film noch einmal ansehen',
  demoPause: 'Film anhalten',
};

const es: Text = {
  demoLook: 'Una piedra tiene su número. Las otras están vacías.',
  demoTap: 'Toca una piedra vacía.',
  demoType: 'Escribe su número y pulsa OK.',
  demoRight: 'Una piedra a la derecha: 1 más.',
  demoDown: 'Una piedra hacia abajo: 10 más.',
  wayLook: 'Momo empieza en una piedra. Las flechas marcan su camino.',
  wayRight: 'Una piedra a la derecha.',
  wayDown: 'Luego una piedra hacia abajo.',
  wayType: '¿Dónde aterriza? Escribe el número.',
  wayRule: '→ es 1 más. ↓ es 10 más.',
  findLook: 'Momo dice un número. ¿Dónde está su piedra?',
  findPoke: 'Una piedra equivocada muestra su número.',
  findRule: 'Las decenas dan la fila; las unidades, la piedra en la fila.',
  familyLook: 'Momo quiere todos los números con {n} unidades.',
  familyTap: 'Toca cada piedra que encaja.',
  familyRule: '¡Ahora brilla toda la familia!',
  demoReplay: 'Ver la película otra vez',
  demoPause: 'Pausar la película',
};

const fr: Text = {
  demoLook: 'Une pierre porte son nombre. Les autres sont vides.',
  demoTap: 'Touche une pierre vide.',
  demoType: 'Écris son nombre, puis OK.',
  demoRight: 'Une pierre à droite : 1 de plus.',
  demoDown: 'Une pierre vers le bas : 10 de plus.',
  wayLook: 'Momo part d’une pierre. Les flèches montrent son chemin.',
  wayRight: 'Une pierre à droite.',
  wayDown: 'Puis une pierre vers le bas.',
  wayType: 'Où arrive-t-elle ? Écris le nombre.',
  wayRule: '→, c’est 1 de plus. ↓, c’est 10 de plus.',
  findLook: 'Momo dit un nombre. Où est sa pierre ?',
  findPoke: 'Une mauvaise pierre montre son nombre.',
  findRule: 'Les dizaines donnent la ligne, les unités la pierre dans la ligne.',
  familyLook: 'Momo veut tous les nombres avec {n} unités.',
  familyTap: 'Touche chaque pierre qui convient.',
  familyRule: 'Maintenant toute la famille brille !',
  demoReplay: 'Revoir le film',
  demoPause: 'Mettre le film en pause',
};

export const gardenDemoTranslations: Record<Locale, Text> = { en, de, es, fr: french(fr) };

export function gardenDemoText(locale: Locale, key: GardenDemoKey, n = 0): string {
  return gardenDemoTranslations[locale][key].replace('{n}', String(n));
}
