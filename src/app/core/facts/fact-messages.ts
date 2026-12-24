import { french } from '../french';
import type { Locale } from '../messages';

/** Words of the starry sky, the chart of facts that turn to gold. */
const en = {
  title: 'Your starry sky',
  how: 'Every sum has a star. Get it right on different days, and it turns to gold.',
  homeGold: '{n} golden stars',
  homeGoldOne: '1 golden star',
  homeNone: 'Light your first star!',
  open: 'Look at the sky',
  skies: 'Pick a sky',
  goldOf: '{n} of {total} golden',
  gold: 'golden',
  shining: 'shining',
  tricky: 'on its way',
  waiting: 'still asleep',
  goldText: 'You know this one by heart!',
  shiningText: 'It already shines. A few more days, and it is gold.',
  trickyText: 'It is on its way. The games will bring it back to you.',
  waitingText: 'Play it, and it lights up.',
  practise: 'Play these sums',
  turnedGold: 'Now golden: {facts}',
};
export type FactMessageKey = keyof typeof en;

export const factTranslations: Record<Locale, Record<FactMessageKey, string>> = {
  en,
  de: {
    title: 'Dein Sternenhimmel',
    how: 'Jede Rechnung hat einen Stern. Löse sie an verschiedenen Tagen richtig, dann wird er golden.',
    homeGold: '{n} goldene Sterne',
    homeGoldOne: '1 goldener Stern',
    homeNone: 'Bring deinen ersten Stern zum Leuchten!',
    open: 'Zum Himmel',
    skies: 'Wähle einen Himmel',
    goldOf: '{n} von {total} golden',
    gold: 'golden',
    shining: 'leuchtet',
    tricky: 'unterwegs',
    waiting: 'schläft noch',
    goldText: 'Die kannst du auswendig!',
    shiningText: 'Er leuchtet schon. Noch ein paar Tage, dann ist er golden.',
    trickyText: 'Er ist unterwegs. Die Spiele bringen dir die Rechnung wieder.',
    waitingText: 'Spiel die Rechnung, dann geht der Stern auf.',
    practise: 'Diese Rechnungen spielen',
    turnedGold: 'Jetzt golden: {facts}',
  },
  es: {
    title: 'Tu cielo de estrellas',
    how: 'Cada cuenta tiene una estrella. Acierta en días distintos y se volverá dorada.',
    homeGold: '{n} estrellas doradas',
    homeGoldOne: '1 estrella dorada',
    homeNone: '¡Enciende tu primera estrella!',
    open: 'Mirar el cielo',
    skies: 'Elige un cielo',
    goldOf: '{n} de {total} doradas',
    gold: 'dorada',
    shining: 'brilla',
    tricky: 'en camino',
    waiting: 'aún duerme',
    goldText: '¡Esta te la sabes de memoria!',
    shiningText: 'Ya brilla. Unos días más y será dorada.',
    trickyText: 'Está en camino. Los juegos te la traerán otra vez.',
    waitingText: 'Juega con ella y se encenderá.',
    practise: 'Jugar con estas cuentas',
    turnedGold: 'Ahora doradas: {facts}',
  },
  fr: french({
    title: 'Ton ciel étoilé',
    how: 'Chaque calcul a une étoile. Réussis-le plusieurs jours différents et elle devient dorée.',
    homeGold: '{n} étoiles dorées',
    homeGoldOne: '1 étoile dorée',
    homeNone: 'Allume ta première étoile !',
    open: 'Voir le ciel',
    skies: 'Choisis un ciel',
    goldOf: '{n} dorées sur {total}',
    gold: 'dorée',
    shining: 'brille',
    tricky: 'en chemin',
    waiting: 'dort encore',
    goldText: 'Tu le connais par cœur !',
    shiningText: 'Elle brille déjà. Encore quelques jours et elle sera dorée.',
    trickyText: 'Elle est en chemin. Les jeux te proposeront encore ce calcul.',
    waitingText: 'Joue ce calcul et elle s’allumera.',
    practise: 'Jouer ces calculs',
    turnedGold: 'Maintenant dorées : {facts}',
  }),
};

export function factText(
  locale: Locale,
  key: FactMessageKey,
  values: Record<string, string | number> = {},
): string {
  return factTranslations[locale][key].replace(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? String(values[name]) : match,
  );
}
