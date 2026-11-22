import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { chime, sparkle, streak as streakRun } from '../../core/audio/stingers';
import type { DragonElement } from '../../core/dragons/dragons';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';
import { IMPACT_SECONDS } from './duel-frame';

export type DuelSound = 'start' | 'giggle' | 'zap' | 'poof' | 'nap' | 'storm';
/** How hard an attack lands, for its impact sound. */
export type ImpactSound = 'plain' | 'big' | 'power' | 'ko';

/** The shared stingers draw into this game's channel. */
const bus = (s: SoundOut): Buses => ({
  context: s.context,
  synth: s.synth,
  music: s.out,
  effects: s.out,
});

/**
 * The duel's own sounds on the app's shared audio engine, in the key of the battle tune: the
 * dragon's roar and battle horn, a whoosh per element (a roaring fire ball, a bubbling splash,
 * rustling leaves, a star chime, a soft puff, a rising rainbow), an impact that thumps harder
 * for a critical, a power hit and a knock-out, the right-answer chime that climbs with the
 * streak, a charge hum that rises with the sprite's charge, the sprite's cheeky giggle, its
 * crackling zap, the storm, the sprite going poof and the dragon's sleepy yawn.
 * Component-scoped; the music and the fanfares come from `GameMusic`.
 */
@Injectable()
export class DuelSounds extends SoundEffects {
  private humVoice?: {
    readonly oscillator: OscillatorNode;
    readonly wobble: OscillatorNode;
    readonly gain: GainNode;
    readonly filter: BiquadFilterNode;
  };

  play(kind: DuelSound) {
    this.schedule((s, t) => this.voice(kind, bus(s), t, s.tonic));
  }

  /**
   * The element's whoosh now and its impact when the attack lands, with the right-answer chime;
   * `streak` (hits in a row) lifts the chime.
   */
  attack(element: DragonElement, impact: ImpactSound, streak = 0) {
    this.schedule((s, t) => {
      const b = bus(s);
      this.whoosh(b, element, t, s.tonic);
      this.impact(b, impact, t + IMPACT_SECONDS, s.tonic, streak);
    });
  }

  /** The charge hum follows the charge from 0 (silent) to 1 (a high, fast buzz). */
  hum(level: number) {
    if (level <= 0.02 || !this.enabled) {
      const voice = this.humVoice;
      voice?.gain.gain.setTargetAtTime(0, voice.gain.context.currentTime, 0.05);
      return;
    }
    this.schedule((s, at) => {
      const voice = (this.humVoice ??= this.startHum(s));
      voice.oscillator.frequency.setTargetAtTime(70 + level * 190, at, 0.08);
      voice.filter.frequency.setTargetAtTime(300 + level * 1400, at, 0.08);
      voice.wobble.frequency.setTargetAtTime(3 + level * 13, at, 0.08);
      voice.gain.gain.setTargetAtTime(0.012 + level * level * 0.05, at, 0.08);
    });
  }

  /** Silencing (and leaving the duel) also stops the charge hum. */
  protected override silence() {
    const voice = this.humVoice;
    this.humVoice = undefined;
    try {
      voice?.oscillator.stop();
      voice?.wobble.stop();
    } catch {
      /* Already stopped. */
    }
    super.silence();
  }

  private startHum(s: SoundOut) {
    const c = s.context;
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
    oscillator.connect(filter).connect(level).connect(gain).connect(s.out);
    oscillator.start();
    wobble.start();
    oscillator.onended = () => {
      for (const node of [oscillator, wobble, filter, gain, depth, level]) node.disconnect();
    };
    return { oscillator, wobble, gain, filter };
  }

  private voice(kind: DuelSound, b: Buses, t: number, r: number) {
    const { synth, effects: o } = b;
    switch (kind) {
      case 'start':
        // A friendly dragon roar, then the battle horn and the drums.
        this.roar(b, t, 0.8);
        for (const [offset, midi, length] of [
          [0.55, r - 12, 0.18],
          [0.75, r - 5, 0.18],
          [0.95, r, 0.6],
        ] as const) {
          synth.note('brass', o, t + offset, midi, length, 1);
          synth.note('horn', o, t + offset, midi - 12, length, 0.7);
        }
        synth.drum('timpani', o, t + 0.55, 0.7);
        synth.drum('timpani', o, t + 0.95, 1);
        synth.drum('crash', o, t + 0.95, 0.6);
        return;
      case 'giggle':
        // The sprite's cheeky "hee-hee-hee": a wrong answer, and nothing worse.
        [0, 0.13, 0.26].forEach((offset, i) => {
          const top = 1250 - i * 90;
          synth.slide(o, t + offset, 0.1, top * 0.8, top, 0.05, 'triangle', 40);
        });
        synth.drum('tock', o, t, 0.35);
        return;
      case 'zap':
        // The sprite's zap: a crackling "bzzt", a soft bump and a dizzy wobble down.
        synth.slide(o, t, 0.22, 1800, 260, 0.035, 'sawtooth');
        for (let i = 0; i < 5; i++)
          synth.hiss(o, t + i * 0.035, 0.025, 5000, 0.08, 'highpass', 1, 0.001);
        synth.drum('lowtom', o, t + 0.2, 0.5);
        synth.slide(o, t + 0.25, 0.45, 520, 330, 0.05, 'sine', 25);
        return;
      case 'storm':
        // The sprite calls up a storm: a low rumble of thunder rolling in.
        synth.hiss(o, t, 1.2, 260, 0.25, 'lowpass', 0.7, 0.15);
        synth.slide(o, t, 1.1, 55, 40, 0.06, 'sawtooth');
        synth.drum('timpani', o, t + 0.1, 0.6);
        synth.drum('lowtom', o, t + 0.5, 0.5);
        return;
      case 'poof':
        // The sprite runs out of puff and vanishes: a pop, a puff of smoke and twinkles.
        synth.slide(o, t, 0.08, 400, 1600, 0.08);
        synth.whoosh(o, t + 0.04, 0.6, 3000, 400, 0.1);
        sparkle(b, t + 0.15, r, 8);
        return;
      case 'nap':
        // The dragon is too tired to go on: a big yawn, a sleepy bell and two soft snores.
        synth.slide(o, t, 0.9, 380, 210, 0.07, 'triangle', 8);
        synth.hiss(o, t, 0.8, 900, 0.03, 'bandpass', 1, 0.2);
        synth.note('celesta', o, t + 0.5, r + 12, 0.4, 0.5);
        synth.note('celesta', o, t + 0.75, r + 7, 0.6, 0.45);
        [0.95, 1.3].forEach((offset, i) =>
          synth.hiss(o, t + offset, 0.3, 320 + i * 60, 0.05, 'lowpass', 2, 0.12),
        );
        return;
    }
  }

  /** Each element flies differently. */
  private whoosh(b: Buses, element: DragonElement, at: number, r: number) {
    const { synth, effects: o } = b;
    switch (element) {
      case 'fire':
        this.breath(b, at, 1);
        return;
      case 'water':
        synth.whoosh(o, at, 0.45, 1200, 500, 0.14);
        [600, 900, 750, 1100].forEach((f, i) =>
          synth.slide(o, at + 0.06 + i * 0.07, 0.06, f, f * 1.6, 0.05),
        );
        return;
      case 'leaf':
        for (let i = 0; i < 5; i++)
          synth.hiss(o, at + i * 0.07, 0.09, 3500 + i * 300, 0.1, 'bandpass', 3, 0.01);
        return;
      case 'star':
        [12, 16, 19, 24].forEach((step, i) =>
          synth.note('celesta', o, at + i * 0.06, r + 12 + step, 0.3, 0.6, i / 4 - 0.4),
        );
        return;
      case 'cloud':
        synth.whoosh(o, at, 0.4, 900, 250, 0.16);
        return;
      case 'rainbow':
        synth.slide(o, at, 0.5, 400, 1600, 0.05);
        for (let i = 0; i < 7; i++)
          synth.note('harp', o, at + i * 0.05, r + 12 + [0, 2, 4, 7, 9, 12, 16][i], 0.25, 0.5);
        return;
    }
  }

  /** The hit lands: a thump, heavier for a critical, a power hit and a knock-out. */
  private impact(b: Buses, kind: ImpactSound, at: number, r: number, streak: number) {
    const { synth, effects: o } = b;
    const weight = kind === 'ko' ? 1.6 : kind === 'power' ? 1.3 : kind === 'big' ? 1.15 : 1;
    synth.drum('kick', o, at, 0.7 * weight);
    synth.drum('tom', o, at, 0.5 * weight);
    synth.hiss(o, at, 0.1 * weight, 1200, 0.18, 'lowpass', 0.8);
    chime(b, at, r, kind === 'plain' ? streak : Math.max(3, streak));
    if (kind === 'plain') return;
    // A critical, power hit or knock-out: a "KAPOW" with a clang and a run up the scale.
    synth.drum('snare', o, at, 0.9);
    synth.drum('crash', o, at, 0.7);
    synth.drum('anvil', o, at + 0.02, 0.5);
    streakRun(b, at + 0.08, r, Math.max(3, streak));
    if (kind === 'power') synth.slide(o, at, 0.3, 220, 110, 0.04, 'square');
    if (kind === 'ko') {
      synth.drum('timpani', o, at, 1);
      synth.slide(o, at, 0.8, 90, 35, 0.12);
      synth.hiss(o, at + 0.05, 0.7, 500, 0.18, 'lowpass', 0.6);
    }
  }

  /** A roar small children enjoy: a growling slide over a breathy rumble. */
  private roar(b: Buses, at: number, volume: number) {
    const { synth, effects: o } = b;
    synth.slide(o, at, 0.5, 150, 95, 0.06 * volume, 'sawtooth', 12);
    synth.slide(o, at, 0.5, 225, 140, 0.03 * volume, 'square', 15);
    synth.hiss(o, at, 0.55, 420, 0.22 * volume, 'bandpass', 0.9, 0.06);
  }

  /** Dragon breath: a whoosh that roars out, and crackles in it. */
  private breath(b: Buses, at: number, size: number) {
    const { synth, effects: o } = b;
    synth.whoosh(o, at, 0.42 * size, 280, 2600, 0.16 * size);
    synth.hiss(o, at, 0.35 * size, 700, 0.12 * size, 'lowpass', 0.7, 0.05);
    for (let i = 0; i < 6; i++)
      synth.hiss(o, at + 0.05 + i * 0.05, 0.02, 3500 + (i % 3) * 900, 0.08, 'bandpass', 2, 0.001);
  }
}
