import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject, Injectable } from '@angular/core';
import { createMixer, type Mixer } from '../../core/audio/mixer';
import { EFFECT_PLAYERS } from '../../core/audio/synth';
import { PlaytestStore } from '../../core/playtest-store';
import { EXTRA_IDS } from './drum-band';
import { BAND_PLAYERS, DrumPlayers } from './drum-players';
import { drumSong, STEPS, type DrumSong } from './drum-songs';

export type DrumEffect = 'start' | 'bonk' | 'layerUp' | 'layerDown' | 'verse' | 'solo' | 'tap';

/** How often the scheduler wakes, and how far ahead it books notes on the audio clock. */
const TICK_MS = 25;
const LOOKAHEAD = 0.12;
/** A drumroll's stroke spacing, in seconds. */
const ROLL_GAP = 0.065;
/** Seconds until the waiting chord of a held beat swells again. */
const WAIT_SECONDS = 3.4;

/** Major pentatonic: whichever mushroom Pom lands on, its note suits the song. */
export const PENTATONIC = [0, 2, 4, 7, 9] as const;

export type ClockSource = 'audio' | 'wall';

/**
 * Keeps one continuous game clock over two sources: the audio clock while the AudioContext runs,
 * the wall clock otherwise. On every switch it re-anchors: the new source picks up where the old
 * one left off, plus the wall time that passed since the last reading, so the clock never jumps
 * and never runs backwards.
 */
export class ClockAnchor {
  private source?: ClockSource;
  private offset = 0;
  private last = 0;
  private lastWall = 0;

  /** The game time now, read from `source` (whose current value is `sourceTime`). */
  read(source: ClockSource, sourceTime: number, wallTime: number): number {
    if (source !== this.source) {
      const estimate =
        this.source === undefined ? wallTime : this.last + Math.max(0, wallTime - this.lastWall);
      this.offset = estimate - sourceTime;
      this.source = source;
    }
    const value = Math.max(this.last, sourceTime + this.offset);
    this.last = value;
    this.lastWall = wallTime;
    return value;
  }

  /** A game time on the current source's own clock, e.g. for `AudioContext` scheduling. */
  toSource(gameTime: number): number {
    return gameTime - this.offset;
  }
}

/** Safari's `navigator.audioSession` (iOS 17+), which lets Web Audio play with the mute switch on. */
interface AudioSessionNavigator {
  audioSession: { type: string };
}
function hasAudioSession(value: unknown): value is AudioSessionNavigator {
  if (!value || typeof value !== 'object' || !('audioSession' in value)) return false;
  const session = (value as { audioSession: unknown }).audioSession;
  return !!session && typeof session === 'object' && 'type' in session;
}

/** A 44-byte WAV with no samples: playing it once unlocks audio on iOS before audioSession. */
const SILENT_WAV =
  'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';

interface Song {
  readonly level: number;
  readonly origin: number;
  readonly period: number;
  readonly song: DrumSong;
}

type Bus = 'music' | 'fx';

/** One bus of the mixer behind a fader of its own, so everything on it can be cut and replaced. */
interface Stage {
  readonly out: GainNode;
  readonly room?: GainNode;
}

/**
 * The mushroom drums' music and sounds. The song is a beat grid on the audio clock: a lookahead
 * scheduler books each eighth note a moment before it sounds, so the beat stays steady however
 * busy the page is, and `now()` gives the game the same clock so Pom lands on the drum hits.
 * Instruments join in layers as the streak grows. Component-scoped so leaving the game releases
 * the audio context; music and effects follow the Settings switches.
 */
@Injectable()
export class DrumSounds {
  private readonly settings = inject(PlaytestStore);
  private readonly document = inject(DOCUMENT);
  private readonly anchor = new ClockAnchor();
  private context?: AudioContext;
  private mixer?: Mixer;
  private readonly stages: Partial<Record<Bus, Stage>> = {};
  private players?: DrumPlayers;
  private scheduler?: ReturnType<typeof setInterval>;
  private current?: Song;
  private nextStep = 0;
  private bars = 0;
  private layers = 1;
  /** Band extras who joined as levels were finished; each adds its own part to every song. */
  private extras = 0;
  private held = false;
  /** When the waiting chord sounds again, on the audio clock. */
  private nextWait = 0;
  private rolling = false;
  private nextRoll = 0;
  private rollStart = 0;
  private paused = false;
  private unlocked = false;
  private destroyed = false;

  readonly now = (): number => {
    const wall = Date.now() / 1000;
    const context = this.context;
    if (context && context.state === 'running')
      return this.anchor.read('audio', context.currentTime, wall);
    return this.anchor.read('wall', wall, wall);
  };

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      clearInterval(this.scheduler);
      this.silence('music');
      this.silence('fx');
      void this.context?.close().catch(() => undefined);
    });
  }

  get latency(): number {
    const context = this.context;
    if (!context) return 0;
    return context.outputLatency || context.baseLatency || 0;
  }

  get enabled(): boolean {
    const audio = this.settings.audio();
    return audio.music || audio.effects;
  }

  private get music() {
    return this.settings.audio().music;
  }

  private get effects() {
    return this.settings.audio().effects;
  }

  toggle() {
    this.settings.toggleSound();
    if (!this.enabled) {
      this.silence('music');
      this.silence('fx');
      this.rolling = false;
    } else {
      this.nextWait = 0;
    }
  }

  unlock() {
    if (this.destroyed || typeof AudioContext === 'undefined') return;
    try {
      const navigator = this.document.defaultView?.navigator;
      if (hasAudioSession(navigator)) {
        navigator.audioSession.type = 'playback';
      } else if (!this.unlocked && typeof Audio !== 'undefined') {
        const silent = new Audio(SILENT_WAV);
        void silent.play()?.catch(() => undefined);
      }
      this.unlocked = true;
      this.ensure();
      if (this.context && this.context.state !== 'running' && !this.paused)
        void this.context.resume().catch(() => undefined);
    } catch {
      // Sound is a bonus: the game is fully playable with the countdown ring and visual beat.
    }
  }

  song(options: { level: number; origin: number; period: number }) {
    const { level, origin, period } = options;
    if (!(period > 0)) return;
    const same = this.current?.level === level;
    this.current = {
      level,
      origin,
      period,
      song: same && this.current ? this.current.song : drumSong(level),
    };
    if (!same) this.bars = 0;
    this.realign();
    this.ensure();
  }

  setLayers(layers: number) {
    this.layers = Math.max(1, Math.min(5, Math.round(layers)));
  }

  setExtras(extras: number) {
    this.extras = Math.max(0, Math.min(EXTRA_IDS.length, Math.round(extras)));
  }

  hold(on: boolean) {
    if (on === this.held) return;
    this.held = on;
    this.silence('music', on ? 0.08 : 0.3);
    this.nextWait = 0;
    if (!on) this.realign();
  }

  stopSong() {
    this.current = undefined;
    this.held = false;
    this.silence('music', 0.25);
  }

  hit(value: number, at?: number) {
    this.withAudio('fx', at, (time, out) => {
      const synth = this.mixer?.buses.synth;
      if (!synth) return;
      const digit = ((Math.round(value) % 10) + 10) % 10;
      const note = this.root + Math.floor(digit / 5) * 12 + PENTATONIC[digit % 5];
      // The palm on the cap, and the note this mushroom sings.
      if (!synth.recorded.hit(digit < 5 ? 'congalow' : 'congahigh', out, time, 0.8))
        synth.drum('conga', out, time, 0.8);
      synth.note('marimba', out, time, note, 0.2, 0.8);
    });
  }

  play(effect: DrumEffect, at?: number) {
    this.withAudio('fx', at, (time, out) => this.effect(effect, time, out));
  }

  roll(on: boolean) {
    if (on === this.rolling) return;
    this.rolling = on;
    if (on) {
      const now = this.now();
      this.rollStart = now;
      this.nextRoll = now + 0.02;
      this.ensure();
    }
  }

  countIn(from: number, period: number) {
    for (let beat = 0; beat < 4; beat++) {
      this.withAudio('fx', from + beat * period, (time, out) => {
        // Two sticks: the first beat a little higher and louder.
        const accent = beat === 0;
        const synth = this.mixer?.buses.synth;
        if (!synth?.recorded.hit('wood', out, time, accent ? 1 : 0.7, accent ? 2 : 0))
          synth?.drum('woodblock', out, time, accent ? 0.9 : 0.6);
      });
    }
  }

  pause() {
    if (this.paused) return;
    this.paused = true;
    this.silence('music');
    this.silence('fx');
    void this.context?.suspend().catch(() => undefined);
  }

  resume() {
    if (!this.paused) return;
    this.paused = false;
    // The pause cut the waiting chord off: it swells again at once.
    this.nextWait = 0;
    const context = this.context;
    if (!context) return;
    void context
      .resume()
      .then(() => {
        if (!this.paused) this.realign();
      })
      .catch(() => undefined);
  }

  /** Creates the audio graph and the scheduler on first use. */
  private ensure() {
    if (this.destroyed || typeof AudioContext === 'undefined') return;
    try {
      if (!this.context) {
        const context = new AudioContext();
        this.context = context;
        this.mixer = createMixer(context);
        const { recorded } = this.mixer.buses.synth;
        // The band first: the synthesised instruments play until it is there.
        void recorded
          .load(BAND_PLAYERS)
          .then(() => recorded.load(['congalow', 'congahigh', 'wood', ...EFFECT_PLAYERS]));
      }
      this.scheduler ??= setInterval(() => this.tick(), TICK_MS);
    } catch {
      this.context = undefined;
    }
  }

  /** Starts the grid at the next eighth step from now, so no past notes pile up. */
  private realign() {
    const song = this.current;
    if (!song) return;
    const half = song.period / 2;
    this.nextStep = Math.max(0, Math.ceil((this.now() - song.origin) / half - 1e-6));
  }

  private tick() {
    const context = this.context;
    if (!context || this.paused || this.destroyed || context.state !== 'running') return;
    const now = this.now();
    const horizon = now + LOOKAHEAD;
    if (this.rolling) {
      while (this.nextRoll < horizon) {
        if (this.effects) {
          // The roll swells while Pom waits, so the wait is felt, not just seen.
          const swell = Math.min(1, (this.nextRoll - this.rollStart) / 2);
          const out = this.stage('fx')?.out;
          if (out)
            this.mixer?.buses.synth.drum('snare', out, this.at(this.nextRoll), 0.12 + swell * 0.16);
        }
        this.nextRoll += ROLL_GAP;
      }
    }
    const song = this.current;
    if (!song) return;
    if (this.held) {
      if (!this.music || context.currentTime < this.nextWait) return;
      this.nextWait = context.currentTime + WAIT_SECONDS;
      this.band()?.wait(song.song, this.bar, context.currentTime + 0.02, WAIT_SECONDS + 0.5);
      return;
    }
    const half = song.period / 2;
    for (;;) {
      const time = song.origin + this.nextStep * half;
      if (time >= horizon) break;
      const step = this.nextStep % STEPS;
      if (step === 0) this.bars++;
      if (time >= now - 0.02 && this.music)
        this.band()?.play({
          song: song.song,
          bar: this.bar,
          step,
          time: this.at(time),
          eighth: half,
          layers: this.layers,
          extras: this.extras,
        });
      this.nextStep++;
    }
  }

  /** Bars of the current song that are behind us. */
  private get bar() {
    return Math.max(0, this.bars - 1);
  }

  private get root() {
    return this.current?.song.root ?? 60;
  }

  private stage(bus: Bus): Stage | undefined {
    const known = this.stages[bus];
    if (known || !this.mixer) return known;
    const { context, music, effects, room } = this.mixer.buses;
    const out = context.createGain();
    out.connect(bus === 'music' ? music : effects);
    let send: GainNode | undefined;
    if (bus === 'music' && room) {
      send = context.createGain();
      send.connect(room);
    }
    return (this.stages[bus] = { out, room: send });
  }

  private band(): DrumPlayers | undefined {
    const stage = this.stage('music');
    if (!stage || !this.mixer) return undefined;
    return (this.players ??= new DrumPlayers(this.mixer.buses, stage.out, stage.room));
  }

  private effect(effect: DrumEffect, time: number, fx: AudioNode) {
    const synth = this.mixer?.buses.synth;
    if (!synth) return;
    const { root } = this;
    switch (effect) {
      case 'start':
        // A springy mushroom boing and a marimba run up the key: off we go.
        synth.slide(fx, time, 0.18, 180, 520, 0.08);
        [0, 4, 7, 12].forEach((step, index) =>
          synth.note('marimba', fx, time + 0.1 + index * 0.08, root + 12 + step, 0.2, 0.9),
        );
        synth.drum('kick', fx, time + 0.1, 0.6);
        synth.drum('tambourine', fx, time + 0.34, 0.6);
        break;
      case 'bonk':
        // Soft and round: a mistake should sound like a mushroom, not a buzzer.
        synth.slide(fx, time, 0.24, 220, 95, 0.12);
        synth.note('marimba', fx, time, root - 12, 0.2, 0.5);
        break;
      case 'layerUp':
        // A new band member joins: bells running up and a shake of the tambourine.
        [12, 16, 19, 24].forEach((step, index) =>
          synth.note('glock', fx, time + index * 0.05, root + step, 0.2, 0.7, index / 4 - 0.4),
        );
        synth.drum('tambourine', fx, time, 0.7);
        break;
      case 'layerDown':
        synth.note('marimba', fx, time, root + 7, 0.2, 0.7);
        synth.note('marimba', fx, time + 0.12, root + 2, 0.3, 0.6);
        break;
      case 'verse':
        // A new verse: a harp flourish over a kick and a soft cymbal.
        [0, 4, 7, 12, 7, 12].forEach((step, index) =>
          synth.note('harp', fx, time + index * 0.08, root + 12 + step, 0.3, 0.7),
        );
        synth.drum('kick', fx, time, 0.7);
        synth.drum('crash', fx, time, 0.25);
        break;
      case 'solo':
        // The drum solo: a tom fill rolling down, then a cymbal.
        (['tom', 'tom', 'lowtom', 'lowtom'] as const).forEach((drum, index) =>
          synth.drum(drum, fx, time + index * 0.09, 0.8, index < 2 ? 0.3 : -0.3),
        );
        synth.drum('crash', fx, time + 0.36, 0.6);
        synth.drum('kick', fx, time + 0.36, 0.8);
        break;
      case 'tap':
        synth.drum('woodblock', fx, time, 0.5);
        break;
    }
  }

  /** Fades out what is playing or booked on a bus; the next sound gets a fresh fader. */
  private silence(bus: Bus, fade = 0.04) {
    const stage = this.stages[bus];
    const context = this.context;
    if (!stage || !context) return;
    delete this.stages[bus];
    const players = bus === 'music' ? this.players : undefined;
    if (bus === 'music') this.players = undefined;
    const time = context.currentTime;
    const nodes = stage.room ? [stage.out, stage.room] : [stage.out];
    for (const { gain } of nodes) {
      gain.setValueAtTime(gain.value, time);
      gain.linearRampToValueAtTime(0, time + fade);
    }
    setTimeout(
      () => {
        players?.dispose();
        for (const node of nodes) node.disconnect();
      },
      (fade + 0.1) * 1000,
    );
  }

  /** A game time on the audio clock; never in the past, which Web Audio would play at once. */
  private at(gameTime: number) {
    const context = this.context;
    if (!context) return 0;
    return Math.max(context.currentTime, this.anchor.toSource(gameTime));
  }

  /** Runs `schedule` with an audio time once the context runs, if that kind of sound is on. */
  private withAudio(
    bus: Bus,
    at: number | undefined,
    schedule: (time: number, out: AudioNode) => void,
  ) {
    if (this.destroyed || this.paused || typeof AudioContext === 'undefined') return;
    if (!(bus === 'fx' ? this.effects : this.music)) return;
    this.ensure();
    const context = this.context;
    if (!context) return;
    const go = () => {
      if (this.destroyed || this.paused || context.state !== 'running') return;
      this.now();
      const stage = this.stage(bus);
      if (stage) schedule(this.at(at ?? this.now()), stage.out);
    };
    if (context.state === 'running') go();
    else
      void context
        .resume()
        .then(go)
        .catch(() => undefined);
  }
}
