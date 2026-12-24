import { Injectable } from '@angular/core';
import { ReadAloud } from '../../shared/read-aloud';

/** Says what goes into the suitcase: hearing the list as well as seeing it helps it stick. */
@Injectable()
export class SuitcaseVoice extends ReadAloud {
  constructor() {
    super('feenland.suitcase-voice.v1');
  }
}
