import { DestroyRef, inject, Injectable } from '@angular/core';
import { PlaytestStore } from '../fairy-defense/playtest-store';

export type ClockSound =
  | 'start'
  | 'tick'
  | 'tock'
  | 'bell'
  | 'chime'
  | 'flutter'
  | 'slip'
  | 'puff'
  | 'hoot'
  | 'golden'
  | 'win';

interface Voice {
  readonly notes: readonly number[];
  readonly step: number;
  readonly length: number;
  readonly wave: OscillatorType;
  /** Each note slides to this share of its pitch. */
  readonly slide?: number;
  readonly peak?: number;
}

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
/** Sounds made from noise rather than notes: a wooden tick, the tock, a breath of air. */
const NOISES = {
  tick: { band: 2600, q: 9, length: 0.035, peak: 0.25 },
  tock: { band: 1500, q: 9, length: 0.045, peak: 0.25 },
  puff: { band: 900, q: 0.8, length: 0.45, peak: 0.22 },
} as const;

const voices: Record<Exclude<ClockSound, 'bell' | keyof typeof NOISES | 'hoot'>, Voice> = {
  start: { notes: [392, 523, 659, 784], step: 0.1, length: 0.3, wave: 'sine' },
  chime: { notes: [784, 988, 1175, 1568], step: 0.09, length: 0.35, wave: 'sine' },
  flutter: {
    notes: [880, 1175, 988, 1319],
    step: 0.05,
    length: 0.08,
    wave: 'triangle',
    slide: 1.3,
  },
  slip: { notes: [392, 330], step: 0.14, length: 0.24, wave: 'triangle' },
  golden: { notes: [1047, 1319, 1568, 2093], step: 0.08, length: 0.3, wave: 'sine' },
  win: { notes: [523, 659, 784, 1047, 784, 1047, 1319], step: 0.12, length: 0.34, wave: 'sine' },
};

/**
 * Synthesized tower sounds: wooden ticks while the hands move, the bronze bell (a strike and a
 * long hum built from a real bell's partials) for a right time, Pip's hoot, a chime that climbs
 * with the streak, the flutter of a creature flying up, a breath of air when the candle goes
 * out and the end-of-day tune. Component-scoped so leaving the game releases the
 * audio context; it follows the effects switch and unlocks on the first tap (the start button).
 */
@Injectable()
export class ClockSounds {
  private readonly settings = inject(PlaytestStore);
  private context?: AudioContext;
  private readonly playing = new Set<AudioScheduledSourceNode>();
  private noise?: AudioBuffer;
  private destroyed = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.silence();
      void this.context?.close().catch(() => undefined);
    });
  }

  get enabled() {
    return this.settings.audio().effects;
  }

  toggle() {
    this.settings.toggle('effects');
    if (!this.enabled) this.silence();
  }

  /**
   * `lift` raises the pitch by semitones, so the chime climbs with the streak; `delay` waits
   * that many seconds first (Pip hoots once the bell has struck).
   */
  play(kind: ClockSound, lift = 0, delay = 0) {
    if (!this.enabled || this.destroyed || typeof AudioContext === 'undefined') return;
    void this.schedule(kind, lift, delay).catch(() => undefined);
  }

  private async schedule(kind: ClockSound, lift: number, delay: number) {
    this.context ??= new AudioContext();
    const context = this.context;
    if (context.state !== 'running') await context.resume();
    if (this.destroyed || !this.enabled || context.state !== 'running') return;
    const start = context.currentTime + 0.02 + delay;
    if (kind === 'bell') return this.bell(context, start);
    if (kind === 'hoot') return this.hoot(context, start);
    if (kind === 'tick' || kind === 'tock' || kind === 'puff')
      return this.hiss(context, NOISES[kind], start);
    const voice = voices[kind];
    const shift = 2 ** (Math.min(lift, 12) / 12);
    voice.notes.forEach((frequency, index) =>
      this.tone(context, voice, frequency * shift, start + index * voice.step),
    );
  }

  /** The strike: every partial at once, each fading at its own pace, and a short clang. */
  private bell(context: AudioContext, time: number) {
    const strike = 392;
    const out = context.createGain();
    out.gain.value = 0.16;
    out.connect(context.destination);
    for (const [ratio, level, seconds] of BELL_PARTIALS) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = strike * ratio;
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(level, time + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0005, time + seconds);
      oscillator.connect(gain).connect(out);
      this.run(oscillator, time, time + seconds, [gain]);
    }
    this.hiss(context, { band: 3200, q: 1.2, length: 0.08, peak: 0.12 }, time, out);
  }

  /** Pip's "hoo-hoo": two soft falling notes with a little breath. */
  private hoot(context: AudioContext, time: number) {
    for (const [offset, from, to, length] of [
      [0, 430, 390, 0.22],
      [0.3, 470, 380, 0.42],
    ] as const) {
      const at = time + offset;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(from, at);
      oscillator.frequency.exponentialRampToValueAtTime(to, at + length);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(0.09, at + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, at + length);
      oscillator.connect(gain).connect(context.destination);
      this.run(oscillator, at, at + length, [gain]);
    }
  }

  /** A burst of filtered noise: a tick of wood, or a breath that blows the candle out. */
  private hiss(
    context: AudioContext,
    sound: { band: number; q: number; length: number; peak: number },
    time: number,
    destination: AudioNode = context.destination,
  ) {
    this.noise ??= whiteNoise(context);
    const source = context.createBufferSource();
    source.buffer = this.noise;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(sound.band, time);
    if (sound.length > 0.2)
      filter.frequency.exponentialRampToValueAtTime(sound.band * 0.4, time + sound.length);
    filter.Q.value = sound.q;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(sound.peak, time + Math.min(0.04, sound.length / 4));
    gain.gain.exponentialRampToValueAtTime(0.001, time + sound.length);
    source.connect(filter).connect(gain).connect(destination);
    this.run(source, time, time + sound.length, [filter, gain]);
  }

  private run(
    source: AudioScheduledSourceNode,
    start: number,
    stop: number,
    nodes: readonly AudioNode[],
  ) {
    this.playing.add(source);
    source.onended = () => {
      this.playing.delete(source);
      source.disconnect();
      for (const node of nodes) node.disconnect();
    };
    source.start(start);
    source.stop(stop);
  }

  private silence() {
    for (const voice of this.playing) voice.stop();
    this.playing.clear();
  }

  private tone(context: AudioContext, voice: Voice, frequency: number, time: number) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = voice.wave;
    oscillator.frequency.setValueAtTime(frequency, time);
    if (voice.slide)
      oscillator.frequency.exponentialRampToValueAtTime(
        frequency * voice.slide,
        time + voice.length,
      );
    const peak = voice.peak ?? (voice.wave === 'square' ? 0.03 : 0.07);
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + voice.length);
    oscillator.connect(gain);
    gain.connect(context.destination);
    this.run(oscillator, time, time + voice.length, [gain]);
  }
}

/** Half a second of white noise, shared by every tick and puff. */
function whiteNoise(context: AudioContext): AudioBuffer {
  const buffer = context.createBuffer(1, Math.round(context.sampleRate * 0.5), context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < data.length; index++) data[index] = Math.random() * 2 - 1;
  return buffer;
}
