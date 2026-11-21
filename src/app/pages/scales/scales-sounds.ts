import { DestroyRef, inject, Injectable } from '@angular/core';
import { PlaytestStore } from '../fairy-defense/playtest-store';

export type ScalesSound =
  | 'start'
  | 'clunk'
  | 'lift'
  | 'creak'
  | 'level'
  | 'glug'
  | 'pour'
  | 'thud'
  | 'blub'
  | 'mmm'
  | 'splash'
  | 'oops'
  | 'tick'
  | 'bubble'
  | 'trumpet'
  | 'jingle';

/**
 * The kitchen's sounds, synthesised so nothing downloads: a brass weight clinking onto a pan,
 * the wooden beam creaking as it swings, a soft thud and a bell when it settles level (the bell
 * climbs with the streak), water pouring and gurgling, the soup blubbing as the timer runs low
 * and bubbling over, Bramble's "mmm" when the food lands, the hearty-pot trumpet and a finish
 * jingle. Component-scoped, so leaving the game frees the audio. Shares the sound-effects switch
 * with the other games.
 */
@Injectable()
export class ScalesSounds {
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

  /**
   * `level` lifts the bell with the streak, or the clunk with the weight's size. `delay` (in
   * seconds) lines a sound up with the 3D world, like a weight landing from Bramble's hand.
   */
  play(kind: ScalesSound, level = 0, delay = 0) {
    if (!this.enabled || this.destroyed || typeof AudioContext === 'undefined') return;
    void this.schedule(kind, level, delay).catch(() => undefined);
  }

  private async schedule(kind: ScalesSound, level: number, delay: number) {
    this.context ??= new AudioContext();
    const c = this.context;
    if (c.state !== 'running') await c.resume();
    if (this.destroyed || !this.enabled || c.state !== 'running') return;
    const t = c.currentTime + 0.02 + delay;
    switch (kind) {
      case 'start':
        [392, 494, 587, 784].forEach((f, i) => this.tone(f, t + i * 0.09, 0.22, 'triangle', 0.06));
        break;
      case 'clunk': {
        // Brass on brass: a dull knock plus a few bright, inharmonic partials that ring out.
        // Heavier weights knock lower.
        const f = 620 - Math.min(1, level) * 300;
        this.tone(f * 0.5, t, 0.1, 'triangle', 0.08, f * 0.3);
        for (const [ratio, volume, ring] of [
          [2.0, 0.035, 0.35],
          [2.76, 0.025, 0.28],
          [5.4, 0.012, 0.16],
        ])
          this.tone(f * ratio, t, ring, 'sine', volume);
        this.hiss(t, 0.04, 3000, 0.05);
        break;
      }
      case 'lift':
        this.tone(380, t, 0.1, 'triangle', 0.05, 520);
        break;
      case 'creak':
        this.creak(t, 0.7);
        break;
      case 'thud':
        // The pans settling: a soft low knock, felt more than heard.
        this.tone(120, t, 0.22, 'sine', 0.12, 60);
        this.hiss(t, 0.08, 300, 0.06);
        break;
      case 'level': {
        const lift = 2 ** (Math.min(level, 6) / 12);
        this.bell(880 * lift, t);
        this.bell(1320 * lift, t + 0.14);
        break;
      }
      case 'glug':
        for (let i = 0; i < 3; i++) this.tone(260 + i * 40, t + i * 0.11, 0.1, 'sine', 0.08, 180);
        break;
      case 'pour':
        // A stream of water whose pitch rises as the pot fills, with a few gulps from the jug.
        this.hiss(t, 0.85, 700, 0.09, 1500, 0.8);
        for (let i = 0; i < 4; i++)
          this.tone(200 + i * 35, t + 0.05 + i * 0.17, 0.09, 'sine', 0.06, 360 + i * 40);
        break;
      case 'blub':
        // One fat bubble popping at the top of the soup.
        this.tone(140 + Math.random() * 60, t, 0.09, 'sine', 0.07, 420);
        break;
      case 'mmm': {
        // Bramble sniffs twice, then hums happily.
        this.hiss(t, 0.09, 2600, 0.05);
        this.hiss(t + 0.14, 0.12, 2400, 0.05);
        const hum = 150 + level * 4;
        this.tone(hum, t + 0.32, 0.6, 'triangle', 0.05, hum * 1.12);
        this.tone(hum * 2, t + 0.32, 0.5, 'sine', 0.02, hum * 2.2);
        break;
      }
      case 'splash':
        this.hiss(t, 0.4, 1200, 0.14, 500);
        this.tone(300, t, 0.2, 'sine', 0.06, 120);
        break;
      case 'oops':
        this.tone(330, t, 0.18, 'triangle', 0.06, 247);
        break;
      case 'tick':
        this.tone(1500, t, 0.04, 'square', 0.02);
        break;
      case 'bubble':
        // The soup bubbles over: a rolling boil and a splash over the rim.
        for (let i = 0; i < 10; i++)
          this.tone(160 + Math.random() * 220, t + i * 0.07, 0.08, 'sine', 0.07, 520);
        this.hiss(t + 0.3, 0.5, 900, 0.1, 400);
        break;
      case 'trumpet':
        [523, 659, 784, 1046].forEach((f, i) =>
          this.tone(f, t + i * 0.11, i === 3 ? 0.5 : 0.14, 'sawtooth', 0.035),
        );
        break;
      case 'jingle':
        [659, 784, 988, 1318, 1175, 1318].forEach((f, i) => this.bell(f, t + i * 0.12));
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
  private bell(frequency: number, time: number, volume = 0.06) {
    this.tone(frequency, time, 0.6, 'sine', volume);
    this.tone(frequency * 2.76, time, 0.25, 'sine', volume / 4);
  }

  /**
   * A wooden beam creaking: a low buzz that sticks and slips, through a hollow resonance, so it
   * sounds like an old timber joint rather than a synth.
   */
  private creak(time: number, duration: number) {
    const c = this.context!;
    const source = c.createOscillator();
    source.type = 'sawtooth';
    source.frequency.setValueAtTime(95, time);
    source.frequency.linearRampToValueAtTime(70, time + duration);
    // The stick-slip: the loudness stutters 20–30 times a second, a little unevenly.
    const stutter = c.createGain();
    stutter.gain.setValueAtTime(0, time);
    for (let at = 0; at < duration; at += 0.03 + Math.random() * 0.02)
      stutter.gain.setValueAtTime(Math.random() < 0.8 ? 1 : 0.2, time + at);
    const body = c.createBiquadFilter();
    body.type = 'bandpass';
    body.frequency.setValueAtTime(700, time);
    body.frequency.linearRampToValueAtTime(450, time + duration);
    body.Q.value = 4;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.11, time + 0.06);
    gain.gain.setValueAtTime(0.11, time + duration * 0.6);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    source.connect(stutter).connect(body).connect(gain).connect(c.destination);
    source.onended = () => {
      source.disconnect();
      stutter.disconnect();
      body.disconnect();
      gain.disconnect();
    };
    source.start(time);
    source.stop(time + duration + 0.02);
  }

  /** Filtered noise: splashes, pouring, sniffs and the knock of a settling pan. */
  private hiss(
    time: number,
    duration: number,
    frequency: number,
    volume: number,
    to?: number,
    hold = 0,
  ) {
    const c = this.context!;
    this.noise ??= (() => {
      const buffer = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      return buffer;
    })();
    const source = c.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(frequency, time);
    if (to) filter.frequency.exponentialRampToValueAtTime(to, time + duration);
    filter.Q.value = 1.2;
    const gain = c.createGain();
    gain.gain.setValueAtTime(volume, time);
    // A held sound (a pouring stream) stays loud for that share of its length, then fades.
    if (hold) gain.gain.setValueAtTime(volume, time + duration * hold);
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
