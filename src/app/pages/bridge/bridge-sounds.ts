import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { midiToHz } from '../../core/audio/notes';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';
import { GNAW_SECONDS } from './bridge-frame';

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

/** The pentatonic of the tune's key (the work song is in F major): every step sounds right. */
const scale = (s: SoundOut) => (s.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]);
const degree = (s: SoundOut, n: number) => scale(s)[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);
const share = (level: number) => Math.max(0, Math.min(1, level));

/** The stingers' sparkle, played into this game's channel. */
const bus = (s: SoundOut): Buses => ({
  context: s.context,
  synth: s.synth,
  music: s.out,
  effects: s.out,
});

/** Wood on wood: a short, dry knock whose pitch says how big the piece is. */
function knockOn(s: SoundOut, at: number, hz: number, volume = 1) {
  const { synth, out } = s;
  synth.partial(out, at, hz, 0.16 * volume, 0.002, 0.07, 'sine', 1.35);
  synth.partial(out, at, hz * 2.7, 0.04 * volume, 0.001, 0.035);
  synth.hiss(out, at, 0.02, 1900, 0.05 * volume, 'bandpass', 2);
}

/** A drop of water: a quick upward bloop. */
function drop(s: SoundOut, at: number, volume = 1) {
  const from = 700 + Math.random() * 500;
  s.synth.slide(s.out, at, 0.05, from, from * 1.9, 0.035 * volume);
}

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;

const VOICES: Record<BridgeSound, Voice> = {
  // Morning at the river: a woodpecker's roll on a trunk, then the marimba runs up to the tune.
  start: (s, at, key) => {
    const { synth, out } = s;
    for (let n = 0; n < 7; n++) knockOn(s, at + n * 0.045, 620 + (n % 2) * 40, 0.55 + n * 0.05);
    [0, 2, 4, 7, 12].forEach((step, index) =>
      synth.note('marimba', out, at + 0.42 + index * 0.085, key + step, 0.2, 0.9, index / 5 - 0.4),
    );
    synth.note('whistle', out, at + 0.85, key + 12, 0.35, 0.45);
  },
  // The cut mark passes a mark: a stick run along a fence, a little higher with every step.
  slide: (s, at, _key, level) => {
    const { synth, out } = s;
    const hz = 420 + share(level) * 520;
    synth.partial(out, at, hz, 0.045, 0.001, 0.035, 'sine', 1.25);
    synth.hiss(out, at, 0.01, 2600, 0.018, 'bandpass', 4);
  },
  // Benno's teeth: fast crunchy nibbles that speed up and bite deeper until the log gives.
  gnaw: (s, at) => {
    const { synth, out } = s;
    const bites = 11;
    for (let n = 0; n < bites; n++) {
      // The bites crowd together towards the end, like a real gnaw.
      const t = at + GNAW_SECONDS * (1 - (1 - n / bites) ** 1.4) * 0.96;
      synth.hiss(out, t, 0.03, 1500 + (n % 3) * 450, 0.07 + n * 0.004, 'bandpass', 3);
      synth.partial(out, t, 230 + (n % 2) * 45, 0.05, 0.001, 0.03, 'triangle', 1.2);
    }
    // Wood chips fly.
    for (let n = 0; n < 4; n++)
      synth.hiss(out, at + 0.15 + n * 0.16, 0.02, 4200 + n * 300, 0.025, 'highpass', 0.8);
  },
  // The log parts: a dry crack and the offcut dropping on the bench.
  crack: (s, at) => {
    const { synth, out } = s;
    synth.hiss(out, at, 0.05, 2800, 0.16, 'bandpass', 1.2, 0.001);
    synth.partial(out, at, 180, 0.2, 0.001, 0.09, 'triangle', 2.2);
    synth.drum('tock', out, at, 0.6);
    knockOn(s, at + 0.14, 300, 0.6);
  },
  // The piece flies: a swish that rises and falls with its arc.
  toss: (s, at) => {
    const { synth, out } = s;
    synth.whoosh(out, at, 0.5, 500, 1900, 0.08);
    synth.whoosh(out, at + 0.4, 0.4, 1900, 700, 0.05);
    synth.slide(out, at, 0.5, 320, 560, 0.02, 'triangle');
  },
  // It fits: the log seats between the deck ends with a deep, round thunk, and the marimba
  // answers a step higher for every first try in the streak.
  fit: (s, at, key, level) => {
    const { synth, out } = s;
    const n = Math.min(Math.max(Math.round(level), 0), 9);
    synth.partial(out, at, 130, 0.3, 0.002, 0.2, 'sine', 1.7);
    knockOn(s, at, 260, 1.1);
    synth.drum('lowtom', out, at, 0.35);
    synth.note('marimba', out, at + 0.06, key + degree(s, n), 0.2, 1, -0.2);
    synth.note('marimba', out, at + 0.15, key + degree(s, n + 2), 0.2, 1, 0.2);
    synth.note('glock', out, at + 0.24, key + 12 + degree(s, n + 4), 0.45, 0.55);
    synth.drum('triangle', out, at + 0.24, 0.4);
    if (n >= 2) sparkle(bus(s), at + 0.32, key, Math.min(8, n + 2));
  },
  // Too short: through the hole and into the river, with droplets and a bob back up.
  splash: (s, at) => {
    const { synth, out } = s;
    synth.whoosh(out, at, 0.45, 2600, 450, 0.17);
    synth.partial(out, at, 150, 0.16, 0.003, 0.2, 'sine', 1.8);
    for (let n = 0; n < 5; n++) drop(s, at + 0.14 + n * 0.07 + Math.random() * 0.03);
    synth.slide(out, at + 0.5, 0.16, 220, 330, 0.04);
  },
  // Too long: a hollow knock on the deck, then the log rolls off, bumping as it goes.
  knock: (s, at) => {
    const { synth, out } = s;
    knockOn(s, at, 210, 1.2);
    synth.partial(out, at, 105, 0.18, 0.002, 0.16, 'sine', 1.5);
    for (let n = 0; n < 6; n++)
      knockOn(s, at + 0.2 + n * 0.075 + n * n * 0.006, 250 - n * 12, 0.5 - n * 0.06);
    synth.slide(out, at + 0.2, 0.5, 190, 120, 0.03, 'triangle', 6);
  },
  // "Hm, not quite": two soft notes falling a third. Kind, never a buzzer.
  oops: (s, at, key) => {
    const { synth, out } = s;
    synth.note('clarinet', out, at, key + 7, 0.14, 0.5);
    synth.note('clarinet', out, at + 0.17, key + (s.minor ? 3 : 4), 0.3, 0.45);
    synth.note('marimba', out, at + 0.17, key - 5, 0.2, 0.3);
  },
  // Three pairs of little feet over the wood, left to right.
  patter: (s, at) => {
    const steps = 14;
    for (let n = 0; n < steps; n++) {
      const t = at + n * 0.085 + (n % 2) * 0.012;
      const pan = (n / (steps - 1)) * 1.2 - 0.6;
      s.synth.drum('tock', s.out, t, 0.14 + (n % 3 === 0 ? 0.06 : 0), pan);
      s.synth.partial(s.out, t, 520 + (n % 3) * 60, 0.03, 0.001, 0.03);
    }
  },
  // Golden teeth: a bright little horn call and a shower of sparkles.
  golden: (s, at, key) => {
    const { synth, out } = s;
    const third = s.minor ? 3 : 4;
    [0, third, 7].forEach((step, index) =>
      synth.note('brass', out, at + index * 0.1, key + step, 0.1, 0.9),
    );
    synth.note('brass', out, at + 0.3, key + 12, 0.55, 1);
    synth.note('horn', out, at + 0.3, key + 7, 0.55, 0.7);
    synth.drum('triangle', out, at + 0.3, 0.7);
    synth.drum('crash', out, at + 0.3, 0.3);
    sparkle(bus(s), at + 0.38, key, 6);
  },
  // The cloud's last seconds: a wood block, firmer as the rain gets close.
  tick: (s, at, _key, level) => {
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1);
  },
  // The rain arrives: drops pattering on leaves and water, and a soft rumble far away.
  rain: (s, at) => {
    const { synth, out } = s;
    synth.hiss(out, at, 1.6, 5200, 0.045, 'highpass', 0.7, 0.35);
    for (let n = 0; n < 14; n++) drop(s, at + 0.1 + n * 0.1 + Math.random() * 0.06, 0.8);
    synth.slide(out, at + 0.25, 1.1, 78, 52, 0.07, 'sine', 5);
    synth.hiss(out, at + 0.25, 0.9, 140, 0.06, 'lowpass', 0.7, 0.2);
  },
  // The last, long gap: a drum roll into a horn call from the lodge.
  finale: (s, at, key) => {
    const { synth, out } = s;
    for (let r = 0; r < 0.6; r += 0.04) synth.drum('snare', out, at + r, 0.1 + r * 0.6);
    synth.drum('timpani', out, at + 0.62, 0.9);
    synth.note('horn', out, at + 0.62, key - 12, 0.7, 0.8);
    synth.note('horn', out, at + 0.62, key - 5, 0.7, 0.6);
    synth.note('brass', out, at + 0.62, key + 7, 0.5, 0.5);
  },
  // A new best score, after the fanfare.
  best: (s, at, key) => {
    const { synth, out } = s;
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, index) =>
      synth.note('glock', out, at + index * 0.07, key + 12 + step, 0.25, 0.8, index / 5 - 0.4),
    );
    synth.drum('triangle', out, at + 0.35, 0.8);
    sparkle(bus(s), at + 0.4, key, 8);
  },
  // A lantern lights on the lodge: the match's little puff, then a glassy chime that hangs.
  lantern: (s, at, key) => {
    const { synth, out } = s;
    synth.hiss(out, at, 0.06, 3600, 0.04, 'bandpass', 1.5);
    const f = midiToHz(key + 24);
    synth.partial(out, at + 0.08, f, 0.07, 0.003, 0.7);
    synth.partial(out, at + 0.08, f * 3.01, 0.02, 0.002, 0.3);
    synth.note('glass', out, at + 0.08, key + 24, 0.4, 0.6);
    synth.note('celesta', out, at + 0.2, key + 31, 0.5, 0.6);
  },
};

/**
 * The river's sounds, played on the app's shared audio engine in the key of the work song: a
 * woodpecker to start, the cut mark ticking along the ruler like a stick on a fence (higher the
 * further it goes), Benno's crunchy gnawing and the crack as the log parts, the swish of the
 * toss, a deep thunk and a chime (climbing with the streak) when the piece fits, a splash or a
 * hollow knock and roll when it does not, little feet over the mended gap, the golden-teeth
 * call, the rain arriving, the last gap's drum roll, and the new-best and lantern flourishes
 * after the fanfare. Follows the effects switch; the header's sound button switches music and
 * effects together.
 */
@Injectable()
export class BridgeSounds extends SoundEffects {
  /**
   * `level` is the cut mark's share of the ruler (0–1) for `slide`, the streak for `fit` and the
   * seconds left for `tick`; `delay` (seconds) lines a sound up behind another.
   */
  play(kind: BridgeSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
