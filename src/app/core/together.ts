import { french } from './french';
import type { Locale } from './messages';

const en = {
  title: 'Play together',
  invite: 'Two children, one screen: pull the rope!',
};
export type TogetherKey = keyof typeof en;

const TEXTS: Record<Locale, Record<TogetherKey, string>> = {
  en,
  de: {
    title: 'Zu zweit spielen',
    invite: 'Zwei Kinder, ein Bildschirm: Zieht am Seil!',
  },
  es: {
    title: 'Jugar juntos',
    invite: 'Dos niños, una pantalla: ¡tirad de la cuerda!',
  },
  fr: french({
    title: 'Jouer à deux',
    invite: 'Deux enfants, un écran : tirez sur la corde !',
  }),
};

/** The name of the game for two, and how the other pages ask into it. */
export function togetherText(locale: Locale, key: TogetherKey): string {
  return TEXTS[locale][key];
}
