import { Locale } from '../messages';
import { french } from '../french';

/**
 * The header's player chip strings. They live apart from player-messages.ts because the app shell
 * loads them on every page, and the start screens' strings would weigh down the initial bundle.
 */
export const PLAYER_CHIP_MESSAGES = {
  en: {
    trialBadge: 'Just trying',
    chipLabel: 'Playing as {name}. Switch player',
    chipTrial: 'Just trying. Switch player',
  },
  de: {
    trialBadge: 'Nur zum Ausprobieren',
    chipLabel: 'Du spielst als {name}. Spielfigur wechseln',
    chipTrial: 'Nur zum Ausprobieren. Spielfigur wechseln',
  },
  es: {
    trialBadge: 'Solo probando',
    chipLabel: 'Juegas como {name}. Cambiar de personaje',
    chipTrial: 'Solo probando. Cambiar de personaje',
  },
  fr: french({
    trialBadge: 'Juste pour essayer',
    chipLabel: 'Tu joues avec {name}. Changer de personnage',
    chipTrial: 'Juste pour essayer. Changer de personnage',
  }),
} as const satisfies Record<Locale, Record<string, string>>;

export type PlayerChipKey = keyof (typeof PLAYER_CHIP_MESSAGES)['en'];

export function playerChipText(
  locale: Locale,
  key: PlayerChipKey,
  values: Record<string, string> = {},
): string {
  return PLAYER_CHIP_MESSAGES[locale][key].replace(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? (values[name] ?? match) : match,
  );
}
