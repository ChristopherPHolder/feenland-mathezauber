import { Locale } from '../../core/messages';
import { heroLine, type HeroWords, heroText } from '../../core/players/hero-words';
import { french } from '../../core/french';

/**
 * Words for Olli's voice and the drag-and-drop tray. Kept apart from the market's main
 * messages; none of them carries an amount the child has to work out.
 */
const en = {
  voiceToggle: 'Olli reads the questions aloud',
  voiceAgain: 'Hear it again',
  voicePayList: 'Pay for everything on the list: put the coins on the tray.',
  voiceLeftList: heroLine(
    '{name} pays for the list. How much is left in {her|his} purse?',
    'You pay for the list. How much is left in your purse?',
  ),
  voiceRight: 'Right!',
  voiceCheer1: 'Well done!',
  voiceCheer2: 'Super!',
  voiceCheer3: 'You did it!',
  voiceDropHere: 'Tap or drag the coins onto the tray.',
  voiceDropHereTill: 'Tap or drag the coins from the till.',
};

export type VoiceMessageKey = keyof typeof en;
type Messages = Record<VoiceMessageKey, string>;

const de: Messages = {
  voiceToggle: 'Olli liest die Fragen vor',
  voiceAgain: 'Noch einmal hören',
  voicePayList: 'Bezahle alles auf der Liste: Leg die Münzen auf das Tablett.',
  voiceLeftList: heroLine(
    '{name} bezahlt die Liste. Wie viel bleibt im Geldbeutel?',
    'Du bezahlst die Liste. Wie viel bleibt im Geldbeutel?',
  ),
  voiceRight: 'Richtig!',
  voiceCheer1: 'Gut gemacht!',
  voiceCheer2: 'Super!',
  voiceCheer3: 'Geschafft!',
  voiceDropHere: 'Tippe oder zieh die Münzen auf das Tablett.',
  voiceDropHereTill: 'Tippe oder zieh die Münzen aus der Kasse.',
};

const es: Messages = {
  voiceToggle: 'Olli lee las preguntas en voz alta',
  voiceAgain: 'Escuchar otra vez',
  voicePayList: 'Paga todo lo de la lista: pon las monedas en la bandeja.',
  voiceLeftList: heroLine(
    '{name} paga la lista. ¿Cuánto le queda en el monedero?',
    'Pagas la lista. ¿Cuánto te queda en el monedero?',
  ),
  voiceRight: '¡Correcto!',
  voiceCheer1: '¡Muy bien!',
  voiceCheer2: '¡Genial!',
  voiceCheer3: '¡Lo lograste!',
  voiceDropHere: 'Toca o arrastra las monedas a la bandeja.',
  voiceDropHereTill: 'Toca o arrastra las monedas de la caja.',
};

const fr: Messages = {
  voiceToggle: 'Olli lit les questions à voix haute',
  voiceAgain: 'Écouter encore',
  voicePayList: 'Paie tout ce qui est sur la liste : pose les pièces sur le plateau.',
  voiceLeftList: heroLine(
    '{name} paie la liste. Combien reste-t-il dans son porte-monnaie ?',
    'Tu paies la liste. Combien reste-t-il dans ton porte-monnaie ?',
  ),
  voiceRight: 'Bravo !',
  voiceCheer1: 'Bien joué !',
  voiceCheer2: 'Super !',
  voiceCheer3: 'Tu as réussi !',
  voiceDropHere: 'Touche ou glisse les pièces sur le plateau.',
  voiceDropHereTill: 'Touche ou glisse les pièces de la caisse.',
};

export const voiceTranslations: Record<Locale, Messages> = { en, de, es, fr: french(fr) };

export function voiceText(locale: Locale, hero: HeroWords, key: VoiceMessageKey): string {
  return heroText(voiceTranslations[locale][key], hero);
}
