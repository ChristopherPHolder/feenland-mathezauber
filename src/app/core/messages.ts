import type { en } from './messages/en';
import type { StepId } from './schoolbook/steps';

/** Every message, and the school book's practice levels by their ids (`zr2-31-2`). */
export type MessageKey = keyof typeof en | StepId;
export type Messages = { [K in MessageKey]: string };
export const locales = ['en', 'de', 'es', 'fr'] as const;
export type Locale = (typeof locales)[number];

/**
 * Each language is a download of its own (`messages/<locale>.ts`), so a child gets one table and
 * not four (#518). The app fetches the first before it starts (`main.ts`), and another when
 * somebody picks it. Import a table directly only in specs and in pages that load on demand.
 */
const TABLES: Readonly<Record<Locale, () => Promise<Messages>>> = {
  en: () => import('./messages/en').then((m): Messages => m.en),
  de: () => import('./messages/de').then((m) => m.de),
  es: () => import('./messages/es').then((m) => m.es),
  fr: () => import('./messages/fr').then((m) => m.fr),
};
const ready = new Map<Locale, Messages>();

/** The table of a language that is here already. */
export function messagesFor(locale: Locale): Messages | undefined {
  return ready.get(locale);
}

export function addMessages(locale: Locale, table: Messages) {
  ready.set(locale, table);
}

export async function loadMessages(locale: Locale): Promise<void> {
  if (!ready.has(locale)) ready.set(locale, await TABLES[locale]());
}
