import { DestroyRef, inject, Injectable } from '@angular/core';
import type { AudioBuses } from '../../core/audio/audio-engine';
import { AudioEngine } from '../../core/audio/audio-engine';
import { midiToHz } from '../../core/audio/notes';
import { PlaytestStore } from '../../core/playtest-store';
import { GameMusic } from '../../shared/game-music';

export type ClockSound =
  | 'start'
  | 'tick'
  | 'tock'
  | 'key'
  | 'bell'
  | 'chime'
  | 'flutter'
  | 'slip'
  | 'puff'
  | 'hoot'
  | 'golden'
  | 'best';

/** The major pentatonic: every note sits on the clock tower's tune. */
const PENTATONIC = [0, 2, 4, 7, 9];
const degree = (n: number) => PENTATONIC[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);

/**
 * A bronze bell's partials as ratios of its strike note, with their loudness and how long each
 * rings: the deep hum lasts longest, the bright overtones die first, like a real church bell.
 */
const BELL_PARTIALS: readonly (readonly [ratio: number, gain: number, seconds: number])[] = [
  [0.5, 0.5, 4.2],
  [0.503, 0.25, 4.2],
  [1, 0.45, 2.8],
  [1.19, 0.3, 2],
  [1.5, 0.16, 1.5],
  [2, 0.26, 1.3],
  [2.51, 0.1, 0.8],
  [2.66, 0.08, 0.7],
  [3.01, 0.06, 0.5],
];

/** The tower bell: every partial at once, each fading at its own pace, and a short clang. */
function towerBell(buses: AudioBuses, at: number, midi: number, volume = 1) {
  const { synth, effects: out } = buses;
  const strike = midiToHz(midi);
  for (const [ratio, level, seconds] of BELL_PARTIALS)
    synth.partial(out, at, strike * ratio, 0.16 * level * volume, 0.004, seconds);
  synth.hiss(out, at, 0.08, 3200, 0.05 * volume, 'bandpass', 1.2);
}

/** The escapement: a sharp click with a hint of brass ringing in the works. */
function escapement(buses: AudioBuses, at: number, high: boolean, volume = 1) {
  const { synth, effects: out } = buses;
  synth.hiss(out, at, 0.03, high ? 2800 : 1500, 0.22 * volume, 'bandpass', 9);
  synth.partial(out, at, high ? 2350 : 1180, 0.05 * volume, 0.001, 0.04);
  synth.partial(out, at, high ? 4100 : 2900, 0.015 * volume, 0.001, 0.08);
}

/** A cuckoo popping out: the little door, then "cuck-oo" a third apart. */
function cuckoo(buses: AudioBuses, at: number, key: number) {
  const { synth, effects: out } = buses;
  synth.drum('tock', out, at, 0.35);
  synth.note('whistle', out, at + 0.06, key + 16, 0.14, 0.7);
  synth.note('whistle', out, at + 0.26, key + 12, 0.22, 0.65);
}

type Voice = (buses: AudioBuses, at: number, key: number, level: number) => void;

const VOICES: Record<ClockSound, Voice> = {
  // The clockwork is wound (a ratchet speeding up), then the tower's quarter chime.
  start: (buses, at, key) => {
    for (let n = 0; n < 8; n++) escapement(buses, at + n * 0.07 - n * n * 0.002, n % 2 === 0, 0.6);
    [4, 0, 2, -5].forEach((step, n) =>
      buses.synth.note('bell', buses.effects, at + 0.55 + n * 0.32, key + 12 + step, 0.3, 0.55),
    );
  },
  // The hands move: the escapement ticks and tocks.
  tick: (buses, at) => escapement(buses, at, true),
  tock: (buses, at) => escapement(buses, at, false),
  // A digit on the number pad: a small brass click.
  key: (buses, at) => escapement(buses, at, true, 0.5),
  // The right time: the tower bell strikes.
  bell: (buses, at, key) => towerBell(buses, at, key),
  // The music box plays up the scale, higher with the streak.
  chime: (buses, at, key, streak) => {
    const { synth, effects: out } = buses;
    const root = Math.min(streak, 7);
    [0, 1, 2, 4].forEach((step, n) =>
      synth.note('musicbox', out, at + n * 0.1, key + 12 + degree(root + step), 0.3, 0.85),
    );
    if (streak >= 2) synth.drum('triangle', out, at + 0.3, Math.min(1, 0.3 + streak * 0.1));
  },
  // A new friend flies up: fluttering wings, a rising whistle and twinkles.
  flutter: (buses, at, key) => {
    const { synth, effects: out } = buses;
    for (let n = 0; n < 9; n++)
      synth.hiss(out, at + n * 0.045, 0.03, 1100 + n * 90, 0.08, 'bandpass', 1.6);
    synth.slide(out, at + 0.05, 0.4, 900, 1900, 0.03, 'sine', 30);
    for (let n = 0; n < 4; n++)
      synth.note('celesta', out, at + 0.35 + n * 0.07, key + 24 + degree(n * 2), 0.2, 0.5);
  },
  // Not that time: a soft sproing of a clock spring and a music-box "hmm". Never harsh.
  slip: (buses, at, key) => {
    const { synth, effects: out } = buses;
    synth.drum('tock', out, at, 0.3);
    synth.slide(out, at, 0.3, 330, 250, 0.035, 'triangle', 14);
    synth.note('musicbox', out, at + 0.08, key + 9, 0.2, 0.6);
    synth.note('musicbox', out, at + 0.26, key + 4, 0.3, 0.55);
  },
  // The candle blows out: a breath, a puff, and a little sigh.
  puff: (buses, at, key) => {
    const { synth, effects: out } = buses;
    synth.whoosh(out, at, 0.45, 900, 320, 0.11);
    synth.hiss(out, at + 0.02, 0.06, 600, 0.08, 'lowpass');
    synth.note('flute', out, at + 0.3, key + 4, 0.18, 0.45);
    synth.note('flute', out, at + 0.5, key, 0.4, 0.4);
  },
  // Pip's "hoo-hoo": two soft falling notes with a little breath.
  hoot: (buses, at) => {
    const { synth, effects: out } = buses;
    synth.slide(out, at, 0.22, 430, 390, 0.08);
    synth.slide(out, at + 0.3, 0.42, 470, 380, 0.08);
    synth.hiss(out, at + 0.3, 0.2, 800, 0.02, 'lowpass');
  },
  // A golden time: a harp sweep, the triangle and a ring of glockenspiel.
  golden: (buses, at, key) => {
    const { synth, effects: out } = buses;
    for (let n = 0; n < 10; n++)
      synth.note('harp', out, at + n * 0.04, key + 12 + degree(n), 0.3, 0.45, n / 10 - 0.5);
    synth.drum('triangle', out, at + 0.4, 0.8);
    for (const step of [12, 16, 19, 24]) synth.note('glock', out, at + 0.42, key + step, 0.5, 0.5);
  },
  // A new best: the cuckoo comes out three times.
  best: (buses, at, key) => {
    for (let n = 0; n < 3; n++) cuckoo(buses, at + n * 0.6, key);
    buses.synth.drum('triangle', buses.effects, at + 1.9, 0.7);
  },
};

/**
 * The clock tower's sounds on the app's shared audio engine: the escapement ticking as the hands
 * move, the tower bell (a strike and a long hum built from a real bell's partials) for a right
 * time, Pip's hoot, a music-box run that climbs the streak, the flutter of a friend flying up, a
 * soft spring "sproing" for a slip, the candle puffing out, the golden sweep, the wind-up and
 * quarter chime at the start and the cuckoo for a new best. Everything is in the tune's key.
 * Component-scoped next to `GameMusic`.
 */
@Injectable()
export class ClockSounds {
  private readonly settings = inject(PlaytestStore);
  private readonly engine = inject(AudioEngine);
  private readonly music = inject(GameMusic);
  private destroyed = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => (this.destroyed = true));
  }

  /** What the header's sound button shows: any sound on. */
  get enabled() {
    const { music, effects } = this.settings.audio();
    return music || effects;
  }

  toggle() {
    this.settings.toggleSound();
  }

  /**
   * `level` is the streak, so the chime climbs with it; `delay` waits that many seconds first
   * (Pip hoots once the bell has struck).
   */
  play(kind: ClockSound, level = 0, delay = 0) {
    if (this.destroyed || !this.settings.audio().effects) return;
    void this.schedule(kind, level, delay).catch(() => undefined);
  }

  private async schedule(kind: ClockSound, level: number, delay: number) {
    const buses = await this.engine.ready();
    if (!buses || this.destroyed || !this.settings.audio().effects) return;
    VOICES[kind](buses, buses.context.currentTime + 0.02 + delay, this.music.tonic, level);
  }
}
