import { DestroyRef, inject, Injectable } from '@angular/core';
import { PlaytestStore } from '../fairy-defense/playtest-store';

export type MeadowSound =
  | 'start'
  | 'hop'
  | 'tick'
  | 'bundle'
  | 'oops'
  | 'grow'
  | 'right'
  | 'chime'
  | 'moth'
  | 'fireflies'
  | 'page'
  | 'jingle';

/**
 * The meadow's sounds, synthesised so nothing downloads: a pencil tick for each tally mark (a
 * brighter one for the bundle of five), a little hop, the bar growing, a right-answer chime
 * that climbs with the streak, the moon moth's shimmer, the fireflies and a finish jingle.
 * Component-scoped, so leaving the game frees the audio. Shares the sound-effects switch with
 * the other games.
 */
@Injectable()
export class MeadowSounds {
  private readonly settings = inject(PlaytestStore);
  private context?: AudioContext;
  private noise?: AudioBuffer;
  private destroyed = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      void this.context?.close().catch(() => undefined);
    });
  }

  get enabled() {
    return this.settings.audio().effects;
  }

  toggle() {
    this.settings.toggle('effects');
  }

  /** `level` lifts the right-answer chime with the streak. */
  play(kind: MeadowSound, level = 0) {
    if (!this.enabled || this.destroyed || typeof AudioContext === 'undefined') return;
    void this.schedule(kind, level).catch(() => undefined);
  }

  private async schedule(kind: MeadowSound, level: number) {
    this.context ??= new AudioContext();
    const c = this.context;
    if (c.state !== 'running') await c.resume();
    if (this.destroyed || !this.enabled || c.state !== 'running') return;
    const t = c.currentTime + 0.02;
    switch (kind) {
      case 'start':
        [523, 659, 784].forEach((f, i) => this.tone(f, t + i * 0.1, 0.22));
        break;
      case 'hop':
        this.tone(420, t, 0.12, 'sine', 0.05, 700);
        break;
      case 'tick':
        this.hiss(t, 0.05, 3200, 0.12);
        this.tone(880, t, 0.06, 'triangle', 0.03);
        break;
      case 'bundle':
        this.hiss(t, 0.12, 2400, 0.16, 4200);
        this.bell(1175, t + 0.05);
        break;
      case 'oops':
        this.tone(330, t, 0.18, 'triangle', 0.06, 247);
        break;
      case 'grow':
        this.tone(392, t, 0.12, 'sine', 0.04, 523);
        break;
      case 'right': {
        const lift = 2 ** (Math.min(level, 6) / 12);
        this.bell(880 * lift, t);
        this.bell(1318 * lift, t + 0.1);
        break;
      }
      case 'chime':
        [784, 988, 1175].forEach((f, i) => this.bell(f, t + i * 0.09));
        break;
      case 'moth':
        [1568, 1760, 2093, 1760, 2349].forEach((f, i) =>
          this.tone(f, t + i * 0.07, 0.3, 'sine', 0.025),
        );
        break;
      case 'fireflies':
        [1046, 1318, 1568, 2093].forEach((f, i) => this.bell(f, t + i * 0.08));
        break;
      case 'page':
        this.hiss(t, 0.3, 1200, 0.08, 2600);
        break;
      case 'jingle':
        [784, 988, 1175, 1568, 1318, 1568].forEach((f, i) => this.bell(f, t + i * 0.12));
        break;
    }
  }

  private tone(
    frequency: number,
    time: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.07,
    slideTo?: number,
  ) {
    const c = this.context!;
    const oscillator = c.createOscillator();
    const gain = c.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, time);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, time + duration);
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    oscillator.connect(gain).connect(c.destination);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
    oscillator.start(time);
    oscillator.stop(time + duration + 0.02);
  }

  /** A bell: a pure tone with a soft overtone and a long ring. */
  private bell(frequency: number, time: number) {
    this.tone(frequency, time, 0.6, 'sine', 0.06);
    this.tone(frequency * 2.76, time, 0.25, 'sine', 0.015);
  }

  /** Filtered noise: pencil ticks and turning pages. */
  private hiss(time: number, duration: number, frequency: number, volume: number, to?: number) {
    const c = this.context!;
    this.noise ??= (() => {
      const buffer = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      return buffer;
    })();
    const source = c.createBufferSource();
    source.buffer = this.noise;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(frequency, time);
    if (to) filter.frequency.exponentialRampToValueAtTime(to, time + duration);
    filter.Q.value = 1.2;
    const gain = c.createGain();
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    source.connect(filter).connect(gain).connect(c.destination);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    source.start(time);
    source.stop(time + duration + 0.02);
  }
}
