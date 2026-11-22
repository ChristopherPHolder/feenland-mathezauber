import { Injectable } from '@angular/core';
import { SoundEffects } from '../../shared/sound-effects';

export type BakerySound =
  | 'start'
  | 'knife'
  | 'chop'
  | 'slide'
  | 'pop'
  | 'oops'
  | 'oven'
  | 'ding'
  | 'crunch'
  | 'boing'
  | 'timer'
  | 'trumpet'
  | 'jingle';

/**
 * The bakery's sounds, synthesised so nothing downloads: a knife chop, trays sliding, the oven
 * door, a bake ding that climbs with the streak, the dragon's crunch, the twins' boing-boing,
 * the timer's ding-ding, the golden-oven trumpet and a finish jingle. Component-scoped, so
 * leaving the game frees the audio. Shares the sound-effects switch with the other games.
 */
@Injectable()
export class BakerySounds extends SoundEffects {
  private noise?: AudioBuffer;

  /** `level` lifts the bake ding with the streak. */
  play(kind: BakerySound, level = 0) {
    this.schedule((c, t) => this.cue(c, kind, t, level));
  }

  private cue(c: AudioContext, kind: BakerySound, t: number, level: number) {
    switch (kind) {
      case 'start':
        [523, 659, 784].forEach((f, i) => this.tone(c, f, t + i * 0.1, 0.22));
        break;
      case 'knife':
        this.tone(c, 1320, t, 0.05, 'triangle', 0.04);
        break;
      case 'chop':
        this.hiss(c, t, 0.07, 2600, 0.18);
        this.tone(c, 140, t, 0.12, 'sine', 0.12, 70);
        break;
      case 'slide':
        this.hiss(c, t, 0.35, 900, 0.07, 2400);
        break;
      case 'pop':
        this.tone(c, 660, t, 0.12, 'sine', 0.08, 990);
        break;
      case 'oops':
        this.tone(c, 330, t, 0.18, 'triangle', 0.06, 247);
        break;
      case 'oven':
        this.tone(c, 110, t, 0.35, 'sawtooth', 0.025, 82);
        this.hiss(c, t + 0.25, 0.12, 500, 0.08);
        break;
      case 'ding': {
        const lift = 2 ** (Math.min(level, 6) / 12);
        this.bell(c, 1046 * lift, t);
        this.bell(c, 1318 * lift, t + 0.12);
        break;
      }
      case 'crunch':
        for (let i = 0; i < 4; i++) this.hiss(c, t + i * 0.09, 0.05, 1800 + i * 300, 0.16);
        break;
      case 'boing':
        this.tone(c, 300, t, 0.2, 'sine', 0.09, 620);
        this.tone(c, 340, t + 0.22, 0.2, 'sine', 0.09, 700);
        break;
      case 'timer':
        this.bell(c, 1568, t);
        this.bell(c, 1568, t + 0.28);
        break;
      case 'trumpet':
        [523, 659, 784, 1046].forEach((f, i) =>
          this.tone(c, f, t + i * 0.11, i === 3 ? 0.5 : 0.14, 'sawtooth', 0.035),
        );
        break;
      case 'jingle':
        [784, 988, 1175, 1568, 1318, 1568].forEach((f, i) => this.bell(c, f, t + i * 0.12));
        break;
    }
  }

  private tone(
    c: AudioContext,
    frequency: number,
    time: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.07,
    slideTo?: number,
  ) {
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
  private bell(c: AudioContext, frequency: number, time: number) {
    this.tone(c, frequency, time, 0.6, 'sine', 0.06);
    this.tone(c, frequency * 2.76, time, 0.25, 'sine', 0.015);
  }

  /** Filtered noise: knife chops, crunches and sliding trays. */
  private hiss(
    c: AudioContext,
    time: number,
    duration: number,
    frequency: number,
    volume: number,
    to?: number,
  ) {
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
