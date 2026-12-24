import { Injectable } from '@angular/core';
import { ReadAloud } from '../../shared/read-aloud';

export { pickVoice, speakingSeconds } from '../../shared/read-aloud';

/** Olli reads the market aloud: prices, questions and thanks. */
@Injectable()
export class MarketVoice extends ReadAloud {
  constructor() {
    super('feenland.market-voice.v1');
  }
}
