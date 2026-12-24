import { inject, Injectable } from '@angular/core';
import { LocaleService } from '../../core/locale';
import type { Locale } from '../../core/messages';
import { ReadAloud } from '../../shared/read-aloud';

export { pickVoice, speakingSeconds } from '../../shared/read-aloud';

const CENT: Record<Locale, string> = { en: 'cents', de: 'Cent', es: 'céntimos', fr: 'centimes' };

/** "45 c" is how a coin writes it; read aloud, the letter is the word. */
export function speakCents(text: string, locale: Locale) {
  return text.replace(/(\d)\u00a0c(?!\p{L})/gu, `$1 ${CENT[locale]}`);
}

/** Olli reads the market aloud: prices, questions and thanks. */
@Injectable()
export class MarketVoice extends ReadAloud {
  private readonly language = inject(LocaleService).locale;

  constructor() {
    super('feenland.market-voice.v1');
  }

  override say(text: string) {
    super.say(speakCents(text, this.language()));
  }
}
