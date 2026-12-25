import type { Locale } from '../../core/messages';
import type { XrayPlay } from './xray-game';
import { xrayText, type XrayMessageKey } from './xray-messages';
import { PART_WORDS } from './xray-words';

/** What the child is asked for this patient; the game and its films say the same. */
export function askText(locale: Locale, { task, step }: XrayPlay): string {
  const words = PART_WORDS[locale];
  const say = (key: XrayMessageKey, values: Readonly<Record<string, string | number>> = {}) =>
    xrayText(locale, key, values);
  switch (task.kind) {
    case 'things': {
      const n = task.things.filter(({ food }) => !food).length;
      const many = n > 1;
      if (n < task.things.length) return say(many ? 'askFoodMany' : 'askFoodOne', { n });
      return say(many ? 'askMany' : 'askOne', { n });
    }
    case 'part': {
      const { the, many } = words[task.part];
      return say(many ? 'askParts' : 'askPart', { the });
    }
    case 'does':
      return words[task.part].does ?? '';
    case 'crack':
      return say('askCrack');
    case 'who':
      return say('askWho');
    case 'way': {
      if (task.way === 'air') return say(step ? 'askAirNext' : 'askAir');
      return say(step ? 'askFoodNext' : 'askFood');
    }
  }
}
