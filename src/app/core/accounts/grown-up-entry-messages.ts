import { Locale } from '../messages';
import { french } from '../french';

/**
 * The few grown-up words the eager parts of the app show (the header link and the welcome
 * screen). The grown-up pages' own strings (account-messages.ts) load with those pages.
 */
const en = {
  grownUpsLink: 'Grown-ups: families and classrooms',
  myAccount: 'My account',
  thisDevice: 'This device',
  signedInHelp: 'Signed in. Play or manage players.',
  createAccount: 'Create an account',
  createAccountHelp: 'For parents and teachers',
};

export type GrownUpEntryKey = keyof typeof en;

const translations: Record<Locale, Record<GrownUpEntryKey, string>> = {
  en,
  de: {
    grownUpsLink: 'Für Erwachsene: Familien und Klassen',
    myAccount: 'Mein Konto',
    thisDevice: 'Dieses Gerät',
    signedInHelp: 'Angemeldet. Spielen oder Spieler verwalten.',
    createAccount: 'Konto erstellen',
    createAccountHelp: 'Für Eltern und Lehrkräfte',
  },
  es: {
    grownUpsLink: 'Para personas adultas: familias y clases',
    myAccount: 'Mi cuenta',
    thisDevice: 'Este dispositivo',
    signedInHelp: 'Sesión iniciada. Juega o gestiona jugadores.',
    createAccount: 'Crear una cuenta',
    createAccountHelp: 'Para madres, padres y docentes',
  },
  fr: french({
    grownUpsLink: 'Pour les adultes : familles et classes',
    myAccount: 'Mon compte',
    thisDevice: 'Cet appareil',
    signedInHelp: 'Connexion établie. Jouer ou gérer les joueurs.',
    createAccount: 'Créer un compte',
    createAccountHelp: 'Pour les parents et les enseignants',
  }),
};

export function grownUpEntryText(locale: Locale, key: GrownUpEntryKey): string {
  return translations[locale][key];
}
