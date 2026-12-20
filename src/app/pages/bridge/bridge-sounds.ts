import { Injectable } from '@angular/core';
import { SoundEffects } from '../../shared/sound-effects';

export type BridgeSound =
  /** The round begins. */
  | 'start'
  /** The cut mark moved a step; `level` is its share of the ruler (0–1), so it climbs. */
  | 'slide'
  /** Benno gnaws (about GNAW_SECONDS long), then the log parts with a crack. */
  | 'gnaw'
  | 'crack'
  /** The piece flies to the bridge. */
  | 'toss'
  /** It fits: a woody thunk and a chime that climbs with the streak (`level`). */
  | 'fit'
  /** Too short: it drops into the river. Too long: it knocks on the deck and rolls off. */
  | 'splash'
  | 'knock'
  | 'oops'
  /** The friends patter over the mended gap. */
  | 'patter'
  /** Golden teeth: three first tries in a row. */
  | 'golden'
  /** The last seconds of the rain-cloud timer (`level` = seconds left), and the rain arriving. */
  | 'tick'
  | 'rain'
  /** The last long gap is up. */
  | 'finale'
  /** After the fanfare: a new best score, and a lantern lit on the lodge. */
  | 'best'
  | 'lantern';

/** STUB (contract only, to be built): the river's sounds on the shared audio engine. */
@Injectable()
export class BridgeSounds extends SoundEffects {
  play(kind: BridgeSound, level = 0, delay = 0) {
    void kind;
    void level;
    void delay;
  }
}
