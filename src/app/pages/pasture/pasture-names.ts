import type { Dragon } from '../../core/dragons/dragons';
import type { HatcheryStore } from '../../core/dragons/hatchery-store';
import type { Locale } from '../../core/messages';
import { wildName } from './pasture-dragons';
import { pastureText } from './pasture-messages';

/** A hill dragon's name, or the one a dragon of the child's own has in the hatchery. */
export function nameOf(dragon: Dragon, hatchery: HatcheryStore, locale: Locale): string {
  const key = wildName(dragon);
  return key ? pastureText(locale, key) : hatchery.name(dragon);
}
