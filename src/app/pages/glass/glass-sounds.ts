import { DestroyRef, inject, Injectable } from '@angular/core';
import { PlaytestStore } from '../fairy-defense/playtest-store';

export type GlassSound =
  | 'start'
  | 'tap'
  | 'clink'
  | 'pick'
  | 'turn'
  | 'flip'
  | 'hum'
  | 'cube'
  | 'lift'
  | 'fire'
  | 'chime'
  | 'cool'
  | 'rainbow'
  | 'jingle';

/**
 * The workshop's sounds, synthesised so nothing downloads: a glass tap for each pane, the clink
 * of a piece snapping in, a swish for turning and flipping, the low hum of glass that does not
 * fit, a crystal tick for each cube, the kiln's whoosh and a chime that climbs with the streak,
 * the kiln cooling, a rainbow sparkle and a finish jingle. Component-scoped, so leaving the game
 * frees the audio. Shares the sound-effects switch with the other games.
 */
@Injectable()
export class GlassSounds {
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

  /** `level` lifts the chime with the streak. */
  play(kind: GlassSound, level = 0) {
    if (!this.enabled || this.destroyed || typeof AudioContext === 'undefined') return;
    void this.schedule(kind, level).catch(() => undefined);
  }

  private async schedule(kind: GlassSound, level: number) {
    this.context ??= new AudioContext();
    const c = this.context;
    if (c.state !== 'running') await c.resume();
    if (this.destroyed || !this.enabled || c.state !== 'running') return;
    const t = c.currentTime + 0.02;
    switch (kind) {
      case 'start':
        [659, 784, 988].forEach((f, i) => this.bell(f, t + i * 0.1));
        break;
      case 'tap':
        this.tone(2093, t, 0.08, 'sine', 0.04);
        this.tone(3136, t, 0.05, 'sine', 0.015);
        break;
      case 'clink':
        this.bell(1760, t);
        this.tone(2637, t + 0.04, 0.12, 'triangle', 0.025);
        break;
      case 'pick':
        this.tone(880, t, 0.08, 'sine', 0.04, 1175);
        break;
      case 'turn':
        this.hiss(t, 0.16, 1400, 0.05, 3200);
        this.tone(1568, t + 0.16, 0.12, 'sine', 0.02);
        break;
      case 'flip':
        // A card turning over: a swish down, then a swish up and a soft tap as it lands.
        this.hiss(t, 0.1, 3000, 0.045, 1200);
        this.hiss(t + 0.1, 0.1, 1200, 0.045, 3000);
        this.tone(1318, t + 0.2, 0.1, 'triangle', 0.025);
        break;
      case 'hum':
        this.tone(147, t, 0.45, 'triangle', 0.07, 139);
        this.tone(294, t, 0.4, 'sine', 0.025, 277);
        break;
      case 'cube': {
        // It drops, then clinks onto its stack: the higher the stack, the higher the clink.
        const lift = 2 ** ((Math.min(level, 4) * 2) / 12);
        this.hiss(t, 0.14, 2400, 0.025, 900);
        this.bell(1318 * lift, t + 0.16);
        this.tone(1976 * lift, t + 0.17, 0.08, 'triangle', 0.02);
        break;
      }
      case 'lift':
        this.tone(988, t, 0.14, 'sine', 0.035, 1568);
        this.hiss(t, 0.12, 900, 0.02, 2600);
        break;
      case 'fire':
        this.hiss(t, 0.5, 400, 0.09, 1600);
        this.tone(98, t, 0.5, 'sawtooth', 0.02, 147);
        break;
      case 'chime': {
        const lift = 2 ** (Math.min(level, 6) / 12);
        [1046, 1318, 1568].forEach((f, i) => this.bell(f * lift, t + 0.25 + i * 0.1));
        break;
      }
      case 'cool':
        this.tone(523, t, 0.4, 'sine', 0.05, 330);
        break;
      case 'rainbow':
        [1046, 1175, 1318, 1568, 1760, 2093].forEach((f, i) => this.bell(f, t + i * 0.07));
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
    gain.gain.linearRampToValueAtTime(volume, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    oscillator.connect(gain).connect(c.destination);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
    oscillator.start(time);
    oscillator.stop(time + duration + 0.02);
  }

  /** A glassy bell: a pure tone with a high overtone and a long ring. */
  private bell(frequency: number, time: number) {
    this.tone(frequency, time, 0.7, 'sine', 0.05);
    this.tone(frequency * 2.76, time, 0.3, 'sine', 0.014);
  }

  /** Filtered noise: the kiln's whoosh and the swish of a turning piece. */
  private hiss(time: number, duration: number, frequency: number, volume: number, to?: number) {
    const c = this.context!;
    this.noise ??= (() => {
      const buffer = c.createBuffer(1, c.sampleRate * 0.6, c.sampleRate);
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
