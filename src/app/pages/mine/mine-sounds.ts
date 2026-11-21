import { DestroyRef, inject, Injectable } from '@angular/core';
import { PlaytestStore } from '../fairy-defense/playtest-store';

export type MineSound =
  | 'start'
  | 'clink'
  | 'tick'
  | 'pour'
  | 'fuse'
  | 'crack'
  | 'pay'
  | 'bell'
  | 'bump'
  | 'slip'
  | 'out'
  | 'chime'
  | 'roll'
  | 'lode'
  | 'win';

/** Partials of a struck glass or bell, as multiples of its pitch: inharmonic, so it rings. */
const GLASS = [1, 2.32, 4.25, 6.63] as const;
const BELL = [1, 2.0, 2.76, 5.4] as const;

/**
 * Synthesized mine sounds built from a few voices instead of single beeps: a struck crystal
 * (a pitch with glassy partials that ring out), filtered noise (a gem cascade, the snap of a
 * crack, the cart's rumble on the rails) and a soft tone for tunes.
 *
 * - clink: a small crystal struck, higher for bars and blocks
 * - pour: a cascade of clinks over a hiss of tumbling gems
 * - fuse: a rising crystal chord that ends in one bright ping as the bar snaps together
 * - crack: a glassy snap, then a tinkle of falling gems
 * - roll: the cart rumbling off on its rails with the clack of the joints
 * - bell: Moss's bell; win: a short tune with a harmony
 *
 * Component-scoped so leaving the game releases the audio context; it follows the effects
 * switch and unlocks on the first tap (the start button).
 */
@Injectable()
export class MineSounds {
  private readonly settings = inject(PlaytestStore);
  private context?: AudioContext;
  private master?: GainNode;
  private noiseBuffer?: AudioBuffer;
  private readonly playing = new Set<AudioScheduledSourceNode>();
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

  /** `lift` raises the pitch by semitones, so the chime climbs with the streak. */
  play(kind: MineSound, lift = 0) {
    if (!this.enabled || this.destroyed || typeof AudioContext === 'undefined') return;
    void this.schedule(kind, lift).catch(() => undefined);
  }

  private async schedule(kind: MineSound, lift: number) {
    this.context ??= new AudioContext();
    const context = this.context;
    if (context.state !== 'running') await context.resume();
    if (this.destroyed || !this.enabled || context.state !== 'running') return;
    if (!this.master) {
      this.master = context.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(context.destination);
    }
    const shift = 2 ** (Math.min(lift, 12) / 12);
    this.compose(kind, context.currentTime + 0.02, shift);
  }

  private compose(kind: MineSound, now: number, shift: number) {
    switch (kind) {
      case 'start':
        [392, 523, 659, 784].forEach((f, i) => this.crystal(f, now + i * 0.09, 0.5, 0.06));
        return;
      case 'clink':
        this.crystal(1760 * shift, now, 0.35, 0.05);
        return;
      case 'tick':
        this.tone(660, now, 0.08, 'triangle', 0.05, 0.7);
        return;
      case 'pour':
        this.noise(now, 0.55, 'bandpass', 5200, 0.05, 1.2);
        for (let i = 0; i < 9; i++)
          this.crystal(1400 + ((i * 523) % 1300), now + i * 0.05 + (i % 3) * 0.012, 0.25, 0.03);
        return;
      case 'fuse':
        // Ten tiny clinks gathering, a rising chord, and the bright snap of the bar.
        for (let i = 0; i < 6; i++) this.crystal(1568 + i * 140, now + i * 0.06, 0.18, 0.02);
        [523, 659, 784, 1047].forEach((f, i) =>
          this.tone(f, now + 0.25 + i * 0.08, 0.6, 'sine', 0.045, 1.02),
        );
        this.crystal(2093, now + 0.84, 0.9, 0.08);
        this.noise(now + 0.84, 0.18, 'highpass', 6000, 0.05);
        return;
      case 'crack':
        // The bar strains, snaps, and its gems tinkle down.
        this.tone(220, now, 0.5, 'triangle', 0.035, 1.25);
        this.noise(now + 0.55, 0.12, 'highpass', 2500, 0.12);
        this.crystal(1319, now + 0.55, 0.5, 0.06);
        for (let i = 0; i < 8; i++)
          this.crystal(2400 - i * 110 + (i % 2) * 300, now + 0.62 + i * 0.045, 0.2, 0.025);
        return;
      case 'pay':
        this.crystal(988, now, 0.3, 0.05);
        this.crystal(784, now + 0.08, 0.35, 0.05);
        return;
      case 'bell':
        this.bell(1046, now, 1.2, 0.06);
        return;
      case 'bump':
        this.noise(now, 0.18, 'lowpass', 400, 0.12);
        this.tone(130, now, 0.25, 'triangle', 0.08, 0.6);
        return;
      case 'slip':
        this.tone(392, now, 0.22, 'triangle', 0.05);
        this.tone(330, now + 0.14, 0.28, 'triangle', 0.05);
        return;
      case 'out':
        this.noise(now, 0.4, 'lowpass', 900, 0.05, 0.4);
        [523, 392, 262].forEach((f, i) => this.tone(f, now + i * 0.12, 0.3, 'sine', 0.05, 0.85));
        return;
      case 'chime':
        [784, 988, 1175].forEach((f, i) => this.crystal(f * shift, now + i * 0.09, 0.6, 0.05));
        return;
      case 'roll':
        this.noise(now, 1.3, 'lowpass', 260, 0.14, 2.2);
        for (let i = 0; i < 5; i++) this.noise(now + 0.15 + i * 0.22, 0.05, 'bandpass', 900, 0.06);
        return;
      case 'lode':
        [1047, 1319, 1568, 2093, 2637].forEach((f, i) =>
          this.crystal(f, now + i * 0.07, 0.7, 0.05),
        );
        return;
      case 'win': {
        const tune = [523, 659, 784, 659, 784, 1047];
        const harmony = [392, 523, 523, 523, 659, 784];
        tune.forEach((f, i) => {
          const at = now + i * 0.14 + (i === 5 ? 0.08 : 0);
          const length = i === 5 ? 0.9 : 0.22;
          this.tone(f, at, length, 'triangle', 0.06);
          this.tone(harmony[i], at, length, 'sine', 0.035);
        });
        this.bell(2093, now + 0.86, 1.2, 0.04);
        return;
      }
    }
  }

  /** A struck crystal: the pitch and glassy partials, each dying away faster than the last. */
  private crystal(frequency: number, time: number, length: number, peak: number) {
    GLASS.forEach((ratio, index) =>
      this.tone(
        frequency * ratio,
        time,
        length / (1 + index * 0.8),
        'sine',
        peak / (1 + index * 1.6),
      ),
    );
  }

  /** A small bell: a bell's partials with a long ring on the low ones. */
  private bell(frequency: number, time: number, length: number, peak: number) {
    BELL.forEach((ratio, index) =>
      this.tone(frequency * ratio, time, length / (1 + index * 0.5), 'sine', peak / (1 + index)),
    );
  }

  private tone(
    frequency: number,
    time: number,
    length: number,
    wave: OscillatorType,
    peak: number,
    slide = 1,
  ) {
    const context = this.context;
    if (!context || !this.master) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency, time);
    if (slide !== 1)
      oscillator.frequency.exponentialRampToValueAtTime(frequency * slide, time + length);
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + length);
    oscillator.connect(gain);
    gain.connect(this.master);
    this.start(oscillator, gain, time, length);
  }

  /** Filtered white noise: a hiss, a snap or a rumble; `sweep` moves the filter over it. */
  private noise(
    time: number,
    length: number,
    type: BiquadFilterType,
    frequency: number,
    peak: number,
    sweep = 1,
  ) {
    const context = this.context;
    if (!context || !this.master) return;
    this.noiseBuffer ??= this.makeNoise(context);
    const source = context.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(frequency, time);
    if (sweep !== 1)
      filter.frequency.exponentialRampToValueAtTime(frequency * sweep, time + length);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + length);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    this.start(source, gain, time, length, filter);
  }

  private makeNoise(context: AudioContext) {
    const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  private start(
    source: AudioScheduledSourceNode,
    gain: GainNode,
    time: number,
    length: number,
    filter?: BiquadFilterNode,
  ) {
    this.playing.add(source);
    source.onended = () => {
      this.playing.delete(source);
      source.disconnect();
      filter?.disconnect();
      gain.disconnect();
    };
    source.start(time);
    source.stop(time + length + 0.02);
  }

  private silence() {
    for (const source of this.playing) source.stop();
    this.playing.clear();
  }
}
