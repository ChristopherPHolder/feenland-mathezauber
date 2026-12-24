import type { Locale, Messages } from '../messages';
import { de } from './de';
import { en } from './en';
import { es } from './es';
import { fr } from './fr';

/** Every language at once, for specs. The app loads one at a time: `loadMessages`. */
export const translations: Readonly<Record<Locale, Messages>> = { en, de, es, fr };
