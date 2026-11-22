import { DestroyRef, inject, Injectable } from '@angular/core';
import { AudioEngine, type AudioBuses, type Buses } from '../../core/audio/audio-engine';
import { chime, sparkle, streak as streakRun } from '../../core/audio/stingers';
import { theme } from '../../core/audio/themes';
import { PlaytestStore } from '../../core/playtest-store';

export type DuelSound = 'start' | 'attack' | 'critical' | 'giggle' | 'zap' | 'poof' | 'nap';

/**
 * The duel's own sounds on the app's shared audio engine: the dragon's roar and battle horn,
 * fire breath and a magic hit, a critical "kapow", the sprite's cheeky giggle, its zap, the
 * sprite going poof and the dragon's sleepy yawn. Component-scoped; the music and the
 * fanfares come from `GameMusic`. Everything goes through one gain of its own, so leaving the
 * duel cuts only these sounds.
 */
@Injectable()
export class DuelSounds {
  private readonly engine = inject(AudioEngine);
  private readonly settings = inject(PlaytestStore);
  private lane?: { readonly context: BaseAudioContext; readonly gain: GainNode };
  private generation = 0;
  private destroyed = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.silence();
    });
  }

  /** The header's sound button: on while either the music or the effects are on. */
  get enabled() {
    const { music, effects } = this.settings.audio();
    return music || effects;
  }

  toggle() {
    this.settings.toggleSound();
    if (!this.settings.audio().effects) this.silence();
  }

  /** `streak` is how many hits in a row, so the chime climbs as the child keeps going. */
  play(kind: DuelSound, streak = 0) {
    if (!this.settings.audio().effects || this.destroyed) return;
    const generation = this.generation;
    void this.engine
      .ready()
      .then((buses) => {
        if (
          !buses ||
          this.destroyed ||
          !this.settings.audio().effects ||
          generation !== this.generation
        )
          return;
        this.voice(kind, this.output(buses), buses.context.currentTime + 0.02, streak);
      })
      .catch(() => undefined);
  }

  /** The duel's key (A), so the chimes and horns sit in the battle tune. */
  private get tonic() {
    return 60 + ((((theme('duel').theme.tonic - 60) % 12) + 12) % 12);
  }

  private voice(kind: DuelSound, b: Buses, t: number, streak: number) {
    const { synth, effects: o } = b;
    const r = this.tonic;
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
      case 'attack':
        // Fire breath: a roaring whoosh with crackles, a magic thump and the right-answer chime.
        this.breath(b, t, 1);
        synth.drum('kick', o, t + 0.32, 0.8);
        synth.drum('tom', o, t + 0.32, 0.6);
        chime(b, t + 0.3, r, streak);
        return;
      case 'critical':
        // A critical hit: a bigger breath, a "KAPOW" with a clang and a run up the scale.
        this.breath(b, t, 1.3);
        synth.drum('kick', o, t + 0.32, 1.1);
        synth.drum('snare', o, t + 0.32, 0.9);
        synth.drum('crash', o, t + 0.32, 0.8);
        synth.drum('anvil', o, t + 0.34, 0.6);
        synth.drum('timpani', o, t + 0.32, 0.8);
        streakRun(b, t + 0.4, r, Math.max(3, streak));
        chime(b, t + 0.3, r, Math.max(3, streak));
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

  /** This service's own gain on the effects bus. */
  private output(buses: AudioBuses): Buses {
    if (this.lane?.context !== buses.context) {
      const gain = buses.context.createGain();
      gain.connect(buses.effects);
      this.lane = { context: buses.context, gain };
    }
    return { ...buses, effects: this.lane.gain };
  }

  /** Cuts this service's sounds (and only those); the next cue gets a fresh gain. */
  private silence() {
    this.generation++;
    const lane = this.lane;
    this.lane = undefined;
    if (!lane) return;
    const now = lane.context.currentTime;
    lane.gain.gain.cancelScheduledValues(now);
    lane.gain.gain.setValueAtTime(lane.gain.gain.value, now);
    lane.gain.gain.linearRampToValueAtTime(0, now + 0.04);
    setTimeout(() => lane.gain.disconnect(), 200);
  }
}
