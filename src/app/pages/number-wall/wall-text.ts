import { LocaleService } from '../../core/locale';
import { MessageKey } from '../../core/messages';
import { isWallWord, WallWord, wallWords } from './wall-messages';

/** The app's messages and the ones only this game has. */
export type WallKey = MessageKey | WallWord;

/** The times sign as a picture between two bricks: the German dot is drawn big enough to see. */
export function mortarTimes(i: LocaleService): string {
  const sign = i.t('timesSign');
  return sign === '·' ? '•' : sign;
}
/** Fill `{name}` placeholders in a localized message, formatting numbers for the locale. */
export function wallText(
  i: LocaleService,
  key: WallKey,
  params: Record<string, string | number> = {},
): string {
  const text = isWallWord(key) ? wallWords[i.locale()][key] : i.t(key);
  const values = { x: i.t('timesSign'), d: i.t('divide'), ...params };
  return Object.entries(values).reduce(
    (text, [name, value]) =>
      text.replaceAll(`{${name}}`, typeof value === 'number' ? i.format(value) : value),
    text,
  );
}
