import { DestroyRef, inject, Injectable } from '@angular/core';
import { PlaytestStore } from '../../core/playtest-store';
import type { DragonElement } from '../../core/dragons/dragons';
import { IMPACT_SECONDS } from './duel-frame';

export type DuelSound = 'start' | 'giggle' | 'zap' | 'win' | 'nap' | 'storm';
/** How hard an attack lands, for its impact sound. */
export type ImpactSound = 'plain' | 'big' | 'power' | 'ko';

/**
 * The duel's sounds, made on the spot with Web Audio: a whoosh per element (a roaring fire
 * ball, a bubbling splash, rustling leaves, a star chime, a soft puff, a rising rainbow), an
 * impact that thumps harder for a critical, a power hit and a knock-out, a charge hum that
 * rises with the sprite's charge, a crackling zap, a giggle and a victory tune.
 * Component-scoped; shares the sound-effects switch.
 */
@Injectable()
export class DuelSounds {
  private readonly settings = inject(PlaytestStore);
  private context?: AudioContext;
  private noiseBuffer?: AudioBuffer;
  private readonly voices = new Set<AudioScheduledSourceNode>();
  private humVoice?: {
    oscillator: OscillatorNode;
    wobble: OscillatorNode;
    gain: GainNode;
    filter: BiquadFilterNode;
  };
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

  play(kind: DuelSound) {
    void this.run((c, at) => this.sound(c, kind, at));
  }

  /** The element's whoosh now and its impact when the attack lands. */
  attack(element: DragonElement, impact: ImpactSound) {
    void this.run((c, at) => {
      this.whoosh(c, element, at);
      this.impact(c, impact, at + IMPACT_SECONDS);
    });
  }

  /** The charge hum follows the charge from 0 (silent) to 1 (a high, fast buzz). */
  hum(level: number) {
    if (level <= 0.02 || !this.enabled) {
      if (this.humVoice && this.context)
        this.humVoice.gain.gain.setTargetAtTime(0, this.context.currentTime, 0.05);
      return;
    }
    void this.run((c, at) => {
      const voice = (this.humVoice ??= this.startHum(c));
      voice.oscillator.frequency.setTargetAtTime(70 + level * 190, at, 0.08);
      voice.filter.frequency.setTargetAtTime(300 + level * 1400, at, 0.08);
      voice.wobble.frequency.setTargetAtTime(3 + level * 13, at, 0.08);
      voice.gain.gain.setTargetAtTime(0.012 + level * level * 0.05, at, 0.08);
    });
  }

  private async run(play: (context: AudioContext, at: number) => void) {
    if (!this.enabled || this.destroyed || typeof AudioContext === 'undefined') return;
    try {
      this.context ??= new AudioContext();
      const context = this.context;
      if (context.state !== 'running') await context.resume();
      if (this.destroyed || !this.enabled || context.state !== 'running') return;
      play(context, context.currentTime + 0.02);
    } catch {
      /* No sound on this device. */
    }
  }

  private startHum(c: AudioContext) {
    const oscillator = c.createOscillator();
    oscillator.type = 'sawtooth';
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    const gain = c.createGain();
    gain.gain.value = 0;
    // A wobble on the volume makes it crackle faster as it fills.
    const wobble = c.createOscillator();
    const depth = c.createGain();
    depth.gain.value = 0.4;
    const level = c.createGain();
    level.gain.value = 0.6;
    wobble.connect(depth).connect(level.gain);
    oscillator.connect(filter).connect(level).connect(gain).connect(c.destination);
    oscillator.start();
    wobble.start();
    this.voices.add(oscillator);
    this.voices.add(wobble);
    return { oscillator, wobble, gain, filter };
  }

  private sound(c: AudioContext, kind: DuelSound, at: number) {
    switch (kind) {
      case 'start':
        [392, 523, 659, 784].forEach((f, i) =>
          this.tone(c, f, at + i * 0.09, 0.22, 'triangle', 0.07),
        );
        break;
      case 'giggle':
        [880, 1047, 880, 1175].forEach((f, i) =>
          this.tone(c, f, at + i * 0.07, 0.09, 'sine', 0.06, f * 1.15),
        );
        break;
      case 'zap':
        this.noise(c, at, 0.35, 'bandpass', 3200, 1800, 0.22, 2);
        this.tone(c, 1200, at, 0.3, 'square', 0.035, 90);
        this.tone(c, 70, at, 0.35, 'sawtooth', 0.05, 50);
        break;
      case 'nap':
        [392, 330, 262, 196].forEach((f, i) =>
          this.tone(c, f, at + i * 0.18, 0.4, 'triangle', 0.07),
        );
        break;
      case 'storm':
        this.noise(c, at, 1.2, 'lowpass', 300, 120, 0.25, 0.7);
        this.tone(c, 55, at, 1.1, 'sawtooth', 0.05, 40);
        break;
      case 'win': {
        const tune = [523, 659, 784, 1047, 784, 1047, 1319];
        const beats = [0, 0.12, 0.24, 0.36, 0.56, 0.68, 0.8];
        tune.forEach((f, i) => {
          this.tone(c, f, at + beats[i], i === tune.length - 1 ? 0.7 : 0.18, 'triangle', 0.08);
          this.tone(c, f / 2, at + beats[i], 0.16, 'sine', 0.04);
        });
        break;
      }
    }
  }

  private whoosh(c: AudioContext, element: DragonElement, at: number) {
    switch (element) {
      case 'fire':
        this.noise(c, at, 0.5, 'lowpass', 300, 2200, 0.2, 1);
        this.tone(c, 110, at, 0.45, 'sawtooth', 0.03, 70);
        break;
      case 'water':
        this.noise(c, at, 0.45, 'bandpass', 1200, 500, 0.16, 1.5);
        [600, 900, 750, 1100].forEach((f, i) =>
          this.tone(c, f, at + 0.06 + i * 0.07, 0.06, 'sine', 0.05, f * 1.6),
        );
        break;
      case 'leaf':
        for (let i = 0; i < 5; i++)
          this.noise(c, at + i * 0.07, 0.09, 'bandpass', 3500 + i * 300, 2500, 0.1, 3);
        break;
      case 'star':
        [1319, 1760, 2093, 2637].forEach((f, i) =>
          this.tone(c, f, at + i * 0.06, 0.4, 'sine', 0.045),
        );
        break;
      case 'cloud':
        this.noise(c, at, 0.4, 'lowpass', 900, 250, 0.2, 0.7);
        break;
      case 'rainbow':
        this.tone(c, 400, at, 0.5, 'sine', 0.06, 1600);
        this.tone(c, 600, at + 0.04, 0.46, 'triangle', 0.035, 2400);
        break;
    }
  }

  private impact(c: AudioContext, kind: ImpactSound, at: number) {
    const weight = kind === 'ko' ? 1.6 : kind === 'power' ? 1.3 : kind === 'big' ? 1.15 : 1;
    this.tone(c, 170 * weight, at, 0.18 * weight, 'sine', 0.13, 50);
    this.noise(c, at, 0.1 * weight, 'lowpass', 1600, 300, 0.22, 0.8);
    if (kind === 'plain') return;
    // A bright crack and a sparkle for a critical, power or knock-out.
    this.noise(c, at, 0.07, 'highpass', 4000, 6000, 0.14, 0.7);
    [1568, 2093, 2637].forEach((f, i) => this.tone(c, f, at + 0.03 + i * 0.05, 0.25, 'sine', 0.04));
    if (kind === 'power') this.tone(c, 220, at, 0.3, 'square', 0.04, 110);
    if (kind === 'ko') {
      this.tone(c, 90, at, 0.8, 'sine', 0.16, 35);
      this.noise(c, at + 0.05, 0.7, 'lowpass', 800, 120, 0.2, 0.6);
      this.sound(c, 'win', at + 0.9);
    }
  }

  private tone(
    c: AudioContext,
    frequency: number,
    at: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    slideTo?: number,
  ) {
    const oscillator = c.createOscillator();
    const gain = c.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, at);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, at + duration);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, at + duration);
    oscillator.connect(gain).connect(c.destination);
    this.track(oscillator, gain);
    oscillator.start(at);
    oscillator.stop(at + duration + 0.02);
  }

  /** A burst of filtered noise whose filter sweeps from `from` to `to` Hz. */
  private noise(
    c: AudioContext,
    at: number,
    duration: number,
    type: BiquadFilterType,
    from: number,
    to: number,
    volume: number,
    q: number,
  ) {
    const source = c.createBufferSource();
    source.buffer = this.noiseBuffer ??= this.makeNoise(c);
    const filter = c.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + duration);
    const gain = c.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + Math.min(0.03, duration / 4));
    gain.gain.exponentialRampToValueAtTime(0.0008, at + duration);
    source.connect(filter).connect(gain).connect(c.destination);
    this.track(source, gain);
    source.start(at, Math.random() * 0.5);
    source.stop(at + duration + 0.02);
  }

  private makeNoise(c: AudioContext) {
    const buffer = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  private track(source: AudioScheduledSourceNode, gain: GainNode) {
    this.voices.add(source);
    source.onended = () => {
      this.voices.delete(source);
      source.disconnect();
      gain.disconnect();
    };
  }

  private silence() {
    for (const voice of this.voices) {
      try {
        voice.stop();
      } catch {
        /* Already stopped. */
      }
    }
    this.voices.clear();
    this.humVoice = undefined;
  }
}
