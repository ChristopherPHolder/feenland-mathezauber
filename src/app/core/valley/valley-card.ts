import { french } from '../french';
import type { Locale } from '../messages';

const en = {
  title: 'Dragon Valley',
  start: 'Plant something and see who moves in',
  waiting: 'Somebody is waiting to be found!',
  seed: '1 star seed to plant',
  seeds: '{n} star seeds to plant',
  friends: '{n} friends live here',
  friend: '1 friend lives here',
  open: 'Look',
  back: '{n} is back with a postcard!',
  ship: 'The flying ship is finished!',
  won: 'New for your Dragon Valley: {n}',
};
type Key = keyof typeof en;
const TEXTS: Record<Locale, Record<Key, string>> = {
  en,
  de: {
    title: 'Drachental',
    start: 'Pflanze etwas und schau, wer einzieht',
    waiting: 'Da wartet jemand auf dich!',
    seed: '1 Sternsamen zum Pflanzen',
    seeds: '{n} Sternsamen zum Pflanzen',
    friends: '{n} Freunde wohnen hier',
    friend: '1 Freund wohnt hier',
    open: 'Ansehen',
    back: '{n} ist mit einer Postkarte zurück!',
    ship: 'Das fliegende Schiff ist fertig!',
    won: 'Neu für dein Drachental: {n}',
  },
  es: {
    title: 'Valle de los dragones',
    start: 'Planta algo y mira quién viene a vivir',
    waiting: '¡Alguien te espera!',
    seed: '1 semilla de estrella para plantar',
    seeds: '{n} semillas de estrella para plantar',
    friends: '{n} amigos viven aquí',
    friend: '1 amigo vive aquí',
    open: 'Ver',
    back: '¡{n} ha vuelto con una postal!',
    ship: '¡El barco volador está listo!',
    won: 'Para tu valle de los dragones: {n}',
  },
  fr: french({
    title: 'Vallée des dragons',
    start: 'Plante quelque chose et vois qui s’installe',
    waiting: 'Quelqu’un t’attend !',
    seed: '1 graine d’étoile à planter',
    seeds: '{n} graines d’étoile à planter',
    friends: '{n} amis habitent ici',
    friend: '1 ami habite ici',
    open: 'Voir',
    back: '{n} est de retour avec une carte postale !',
    ship: 'Le bateau volant est prêt !',
    won: 'Pour ta vallée des dragons : {n}',
  }),
};

/** How the rest of the app speaks of the valley, without fetching that page's texts. */
export function valleyCardText(locale: Locale, key: Key, n: string | number = ''): string {
  return TEXTS[locale][key].replace('{n}', String(n));
}
