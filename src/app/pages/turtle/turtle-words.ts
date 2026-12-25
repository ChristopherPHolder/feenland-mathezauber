import type { Locale } from '../../core/messages';
import type { Field } from './turtle-land';
import { turtleText } from './turtle-messages';

/** "wood with 2 houses", for screen readers. */
export function fieldName(locale: Locale, { land, houses }: Field): string {
  const key = houses > 1 ? 'field2' : houses ? 'field1' : 'field0';
  return turtleText(locale, key, { land: turtleText(locale, land), n: houses });
}
