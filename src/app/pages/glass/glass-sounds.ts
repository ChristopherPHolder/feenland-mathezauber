import { DestroyRef, inject, Injectable } from '@angular/core';
import type { AudioBuses } from '../../core/audio/audio-engine';
import { AudioEngine } from '../../core/audio/audio-engine';
import { midiToHz } from '../../core/audio/notes';
import { PlaytestStore } from '../../core/playtest-store';
import { GameMusic } from '../../shared/game-music';

export type GlassSound =
  | 'start'
  | 'tap'
  | 'clink'
  | 'pick'
  | 'turn'
  | 'hum'
  | 'cube'
  | 'fire'
  | 'chime'
  | 'cool'
  | 'rainbow'
  | 'showpiece'
  | 'best';

/** The major pentatonic: any of its notes sounds right over the workshop tune. */
const PENTATONIC = [0, 2, 4, 7, 9];
const degree = (n: number) => PENTATONIC[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);
const pick = <T>(items: readonly T[]) => items[Math.floor(Math.random() * items.length)];

/**
 * A struck piece of glass: a bright fundamental with the inharmonic overtones of a glass plate,
 * a tiny click on top. `ring` stretches the tail, so a pane taps and a goblet rings.
 */
function tink(buses: AudioBuses, at: number, midi: number, volume = 1, ring = 1) {
  const { synth, effects: out } = buses;
  const f = midiToHz(midi);
  synth.partial(out, at, f, 0.08 * volume, 0.002, 0.35 * ring);
  synth.partial(out, at, f * 2.32, 0.03 * volume, 0.001, 0.16 * ring);
  synth.partial(out, at, f * 4.25, 0.014 * volume, 0.001, 0.07 * ring);
  synth.hiss(out, at, 0.012, 7000, 0.025 * volume, 'highpass');
}

/** Wind chimes: a run of glass up the pentatonic. */
function glissando(buses: AudioBuses, at: number, from: number, notes: number, gap = 0.045) {
  for (let n = 0; n < notes; n++)
    buses.synth.note(
      'harp',
      buses.effects,
      at + n * gap,
      from + degree(n),
      0.3,
      0.45,
      n / notes - 0.5,
    );
}

type Voice = (buses: AudioBuses, at: number, key: number, level: number) => void;

const VOICES: Record<GlassSound, Voice> = {
  // The kiln door swings open and the crystal tower wakes up.
  start: (buses, at, key) => {
    const { synth, effects: out } = buses;
    synth.whoosh(out, at, 0.5, 300, 2400, 0.07);
    glissando(buses, at + 0.05, key, 8);
    for (const step of [12, 16, 19]) synth.note('glass', out, at + 0.42, key + step, 0.6, 0.55);
    synth.drum('triangle', out, at + 0.42, 0.6);
  },
  // Glazing a pane or dipping the brush: a light glass tap, never twice the same note.
  tap: (buses, at, key) => tink(buses, at, key + 24 + pick(PENTATONIC), 0.9),
  // Lifting a piece off the tray: a little upward swoop and a ting.
  pick: (buses, at, key) => {
    buses.synth.slide(buses.effects, at, 0.12, 520, 1050, 0.04);
    tink(buses, at + 0.06, key + 31, 0.7);
  },
  // A piece snapping into the leading: two pieces of glass touching and the frame taking it.
  clink: (buses, at, key) => {
    const { synth, effects: out } = buses;
    synth.drum('snap', out, at, 0.45);
    synth.drum('tock', out, at, 0.3);
    tink(buses, at + 0.01, key + 28, 1, 1.4);
    tink(buses, at + 0.045, key + 31, 0.8, 1.6);
    synth.note('glass', out, at + 0.05, key + 19, 0.25, 0.35);
  },
  // Turning or flipping a piece, or the tower: a soft swish through the air.
  turn: (buses, at, key) => {
    buses.synth.whoosh(buses.effects, at, 0.22, 900, 3400, 0.07);
    tink(buses, at + 0.16, key + 26, 0.35);
  },
  // Glass that does not fit: a muffled knock and a soft glass "uh-oh". Never harsh.
  hum: (buses, at, key) => {
    const { synth, effects: out } = buses;
    synth.drum('tock', out, at, 0.35);
    synth.hiss(out, at, 0.08, 1400, 0.05, 'bandpass', 2);
    synth.note('glass', out, at + 0.04, key + 7, 0.14, 0.5);
    synth.note('glass', out, at + 0.22, key + 2, 0.35, 0.45);
  },
  // A glass cube set on the tower: a little block knock and a crystal tick.
  cube: (buses, at, key) => {
    buses.synth.drum('tock', buses.effects, at, 0.45);
    tink(buses, at + 0.01, key + 24 + pick([0, 4, 7]), 0.8, 0.7);
  },
  // The kiln roars: a rush of hot air, a low rumble and crackling embers.
  fire: (buses, at) => {
    const { synth, effects: out } = buses;
    synth.whoosh(out, at, 0.75, 250, 1900, 0.13);
    synth.hiss(out, at, 0.6, 420, 0.12, 'lowpass', 0.7, 0.08);
    synth.slide(out, at, 0.6, 70, 115, 0.05, 'triangle');
    for (let n = 0; n < 7; n++)
      synth.hiss(
        out,
        at + 0.06 + Math.random() * 0.55,
        0.012,
        2200 + Math.random() * 2800,
        0.05,
        'bandpass',
        3,
      );
  },
  // The window comes out of the kiln right: a glass-harmonica arpeggio that climbs the streak.
  chime: (buses, at, key, streak) => {
    const { synth, effects: out } = buses;
    const t = at + 0.28;
    const root = Math.min(streak, 7);
    [0, 2, 4].forEach((step, n) => {
      const midi = key + 12 + degree(root + step);
      synth.note('celesta', out, t + n * 0.09, midi, 0.25, 0.8, n * 0.3 - 0.3);
      tink(buses, t + n * 0.09, midi + 12, 0.45, 1.5);
    });
    synth.note('glass', out, t + 0.18, key + 12 + degree(root + 4), 0.6, 0.6);
    synth.note('bell', out, t, key + degree(root), 0.4, 0.35);
    if (streak >= 2) synth.drum('triangle', out, t + 0.2, Math.min(1, 0.3 + streak * 0.1));
  },
  // The kiln goes cold: steam sighs out and the glass hums down. Nothing lost but the heat.
  cool: (buses, at, key) => {
    const { synth, effects: out } = buses;
    synth.whoosh(out, at, 0.9, 3200, 500, 0.07);
    synth.note('glass', out, at + 0.15, key + 16, 0.25, 0.45);
    synth.note('glass', out, at + 0.45, key + 12, 0.6, 0.45);
  },
  // Rainbow glass: two octaves of wind chimes with twinkles over the top.
  rainbow: (buses, at, key) => {
    const { synth, effects: out } = buses;
    glissando(buses, at, key + 12, 11, 0.04);
    synth.drum('triangle', out, at + 0.4, 0.8);
    synth.drum('tambourine', out, at + 0.4, 0.5);
    for (let n = 0; n < 6; n++)
      tink(
        buses,
        at + 0.45 + n * 0.07 + Math.random() * 0.03,
        key + 36 + pick(PENTATONIC),
        0.4,
        1.4,
      );
    for (const step of [0, 4, 7, 12])
      synth.note('glass', out, at + 0.42, key + 12 + step, 0.8, 0.4);
  },
  // The showpiece window: a little horn call, the last stretch begins.
  showpiece: (buses, at, key) => {
    const { synth, effects: out } = buses;
    synth.note('horn', out, at, key + 7, 0.12, 0.7);
    synth.note('horn', out, at + 0.15, key + 7, 0.12, 0.7);
    synth.note('horn', out, at + 0.3, key + 12, 0.5, 0.8);
    synth.drum('timpani', out, at + 0.3, 0.5);
    synth.drum('triangle', out, at + 0.3, 0.6);
    tink(buses, at + 0.3, key + 31, 0.5, 2);
  },
  // A new best for the commission: a glittering run up and a ring of glass.
  best: (buses, at, key) => {
    const { synth, effects: out } = buses;
    for (let n = 0; n < 8; n++)
      synth.note('glock', out, at + n * 0.06, key + 12 + degree(n), 0.2, 0.7, n / 8 - 0.4);
    synth.drum('tambourine', out, at, 0.6);
    synth.drum('triangle', out, at + 0.48, 0.9);
    for (const step of [12, 16, 19, 24]) synth.note('glass', out, at + 0.48, key + step, 0.9, 0.45);
  },
};

/**
 * The workshop's sounds, synthesised on the app's shared audio engine: a glass tap for each
 * pane, the clink of a piece snapping in, a swish for turning, a soft glass "uh-oh" for glass
 * that does not fit, a knock for each cube, the kiln's roar with a chime that climbs the
 * streak, the kiln cooling, rainbow wind chimes, the showpiece horn call and a new-best run.
 * Everything is in the workshop tune's key. Component-scoped next to `GameMusic`.
 */
@Injectable()
export class GlassSounds {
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

  /** `level` lifts the chime with the streak; `delay` waits that many seconds first. */
  play(kind: GlassSound, level = 0, delay = 0) {
    if (this.destroyed || !this.settings.audio().effects) return;
    void this.schedule(kind, level, delay).catch(() => undefined);
  }

  private async schedule(kind: GlassSound, level: number, delay: number) {
    const buses = await this.engine.ready();
    if (!buses || this.destroyed || !this.settings.audio().effects) return;
    VOICES[kind](buses, buses.context.currentTime + 0.02 + delay, this.music.tonic, level);
  }
}
