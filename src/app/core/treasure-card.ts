import { french } from './french';
import type { Locale } from './messages';

const en = { title: 'My treasures', help: 'See what you have collected', open: 'Look' };
const TEXTS: Record<Locale, typeof en> = {
  en,
  de: { title: 'Meine Schätze', help: 'Schau, was du gesammelt hast', open: 'Ansehen' },
  es: { title: 'Mis tesoros', help: 'Mira lo que has reunido', open: 'Ver' },
  fr: french({ title: 'Mes trésors', help: 'Regarde ce que tu as réuni', open: 'Voir' }),
};

/** How Home asks into the treasures page, without fetching that page's texts. */
export function treasureCardText(locale: Locale, key: keyof typeof en): string {
  return TEXTS[locale][key];
}
