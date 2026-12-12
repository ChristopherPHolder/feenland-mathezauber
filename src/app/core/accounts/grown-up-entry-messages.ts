import { Locale } from '../messages';

/**
 * The few grown-up words the eager parts of the app show (the header link and the welcome
 * screen). The grown-up pages' own strings (account-messages.ts) load with those pages.
 */
const en = {
  grownUpsLink: 'Grown-ups: families and classrooms',
  createAccount: 'Create an account',
  createAccountHelp: 'For parents and teachers',
};

export type GrownUpEntryKey = keyof typeof en;

const translations: Record<Locale, Record<GrownUpEntryKey, string>> = {
  en,
  de: {
    grownUpsLink: 'Für Erwachsene: Familien und Klassen',
    createAccount: 'Konto erstellen',
    createAccountHelp: 'Für Eltern und Lehrkräfte',
  },
  es: {
    grownUpsLink: 'Para personas adultas: familias y clases',
    createAccount: 'Crear una cuenta',
    createAccountHelp: 'Para madres, padres y docentes',
  },
  fr: {
    grownUpsLink: 'Pour les adultes : familles et classes',
    createAccount: 'Créer un compte',
    createAccountHelp: 'Pour les parents et les enseignants',
  },
};

export function grownUpEntryText(locale: Locale, key: GrownUpEntryKey): string {
  return translations[locale][key];
}
