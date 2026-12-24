import { DestroyRef, effect, inject, Injectable, Injector, untracked } from '@angular/core';
import { UsageAnalytics } from '../core/analytics/usage-analytics';
import { AudioEngine, type Buses } from '../core/audio/audio-engine';
import { Band } from '../core/audio/band';
import { Ensemble } from '../core/audio/ensemble';
import { compiledScore, type Score } from '../core/audio/score';
import * as stingers from '../core/audio/stingers';
import { EFFECT_PLAYERS } from '../core/audio/synth';
import { theme, type ThemeName } from '../core/audio/themes';
import type { Countdown } from './countdown';

/** A game's music: its score, or the name of a tune that still plays on the synthesiser. */
export type Tune = ThemeName | Score;

const keyOf = (tune: Tune) => (typeof tune === 'string' ? theme(tune).theme : tune);

/**
 * A game's soundtrack and its big moments. Provide it in the game component:
 *
 * - `play(BAKERY_MUSIC)` when the game opens (menus run at intensity 0), `intensity(1)` once a
 *   round starts, `intensity(2)` for a streak or the last stretch, `hurry(true)` when a timer
 *   is nearly out;
 * - `pause()` / `resume()` with the game's pause menu;
 * - `win(stars)`, `lose()`, `nearly()` or `timeUp()` when a round ends: they stop the tune and
 *   play the fanfare in its key, and return how long it lasts in milliseconds.
 *
 * Music follows the music switch, fanfares the effects switch. Leaving the game fades out.
 */
@Injectable()
export class GameMusic {
  private readonly engine = inject(AudioEngine);
  private readonly injector = inject(Injector);
  /** A round starting or being lost is also what the usage statistics count. */
  private readonly analytics = inject(UsageAnalytics);
  private band?: Band | Ensemble;
  private current?: Tune;
  private wanted?: Tune;
  /** The last tune asked for, so fanfares stay in its key after it stops. */
  private key: Pick<Score, 'tonic' | 'minor'> = { tonic: 60 };
  private level = 0;
  private hurried = false;
  private paused = false;
  private destroyed = false;
  private resumeTimer?: ReturnType<typeof setTimeout>;
  /** The game's own way into the effects bus, so its fanfares stop when the game is left. */
  private channel?: { readonly node: GainNode; readonly context: BaseAudioContext };

  constructor() {
    effect(() => {
      // Turning the music switch on starts the tune again; off stops it.
      const on = this.engine.musicOn;
      if (on) this.sync();
      else this.stopBand(0.3);
    });
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      clearTimeout(this.resumeTimer);
      this.stopBand(0.6);
      this.closeChannel();
    });
  }

  /** The tonic of the playing (or last played) theme, for games' own effects to match. */
  get tonic(): number {
    return normalise(this.key.tonic);
  }

  /** Whether the playing (or last played) theme is in a minor key. */
  get minor(): boolean {
    return !!this.key.minor;
  }

  /** Starts a tune (or keeps it going if it is already playing). */
  play(tune: Tune, intensity = this.level) {
    clearTimeout(this.resumeTimer);
    this.wanted = tune;
    this.key = keyOf(tune);
    this.level = intensity;
    this.paused = false;
    if (this.current !== tune) this.stopBand(0.5);
    this.sync();
    this.band?.setIntensity(this.hurried ? 2 : intensity);
    if (intensity >= 1) this.analytics.roundStarted();
  }

  /** 0 calm, 1 playing, 2 excited. */
  intensity(level: number) {
    this.level = level;
    this.band?.setIntensity(this.hurried ? Math.max(2, level) : level);
    if (level >= 1) this.analytics.roundStarted();
  }

  /** The last seconds of a timer: the band speeds up and plays everything it has. */
  hurry(on: boolean) {
    if (this.hurried === on) return;
    this.hurried = on;
    this.band?.setTempo(on ? 1.15 : 1);
    this.band?.setIntensity(on ? 2 : this.level);
  }

  /**
   * Lets a round timer drive the band: it hurries once the seconds left drop to
   * `hurry(totalSeconds)` and calms down when the timer stops, and `tick` (if given) plays once
   * for each of the last `ticks` seconds.
   */
  follow(
    timer: Countdown,
    options: {
      hurry: (totalSeconds: number) => number;
      ticks?: number;
      tick?: (secondsLeft: number) => void;
    },
  ) {
    let ticked = 0;
    effect(
      () => {
        const running = timer.running();
        const left = timer.secondsLeft();
        const total = timer.total();
        untracked(() => {
          const counting = running && left > 0;
          this.hurry(counting && left <= options.hurry(total));
          if (counting && options.tick && left <= (options.ticks ?? 3) && left !== ticked) {
            options.tick(left);
          }
          ticked = counting ? left : 0;
        });
      },
      { injector: this.injector },
    );
  }

  pause() {
    this.paused = true;
    this.band?.hold();
  }

  resume() {
    this.paused = false;
    if (this.band) this.band.resume();
    else this.sync();
  }

  /** Stops the tune (it starts again with the next `play`). */
  stop(fade = 0.6) {
    clearTimeout(this.resumeTimer);
    this.wanted = undefined;
    this.stopBand(fade);
  }

  /**
   * The winner's fanfare; 3 stars brings the crowd. Returns its length in ms. `then: 'resume'`
   * brings the tune back afterwards, for a win in the middle of a game (a wall built, a wave
   * cleared); the default leaves it quiet for the finish card.
   */
  win(stars = 3, then: 'stop' | 'resume' = 'stop'): number {
    const tune = this.wanted;
    const ms = this.sting((buses, at, tonic) => stingers.fanfare(buses, at, tonic, stars));
    if (then === 'resume' && tune) this.later(() => this.play(tune), ms);
    return ms;
  }

  /** The sad trombone, for a race or duel that was lost. */
  lose(): number {
    this.analytics.roundLost('lose');
    return this.sting((buses, at, tonic) => stingers.sadTrombone(buses, at, tonic));
  }

  /** A gentle "aww" for a round that ended without a win, softer than `lose`. */
  nearly(): number {
    this.analytics.roundLost('nearly');
    return this.sting((buses, at, tonic) => stingers.nearly(buses, at, tonic));
  }

  /** An alarm bell and an "uh-oh" for a timer running out. */
  timeUp(): number {
    this.analytics.roundLost('time-up');
    return this.sting((buses, at, tonic) => stingers.timeUp(buses, at, tonic));
  }

  /** The time's-up alarm without stopping the tune, for a timer that runs out mid-round. */
  alarm() {
    this.effect((buses, at) => stingers.timeUp(buses, at, this.tonic));
  }

  /** A run up the scale for a streak or combo, without stopping the music. */
  streak(size: number) {
    this.effect((buses, at) => stingers.streak(buses, at, this.tonic, size));
  }

  /** "Three, two, one" ticks, then `go`. */
  count(go = false) {
    this.effect((buses, at) => stingers.count(buses, at, this.tonic, go), false);
  }

  /** A clock tick for a timer that is running low. */
  tick(urgent = false) {
    this.effect((buses, at) => stingers.tick(buses, at, urgent), false);
  }

  /** A right answer: a chime that climbs as the streak grows. */
  correct(streakSize = 0) {
    this.effect((buses, at) => stingers.chime(buses, at, this.tonic, streakSize), false);
  }

  /** A wrong answer: a soft bonk and "uh-oh". */
  wrong() {
    this.effect((buses, at) => stingers.oops(buses, at, this.tonic), false);
  }

  /** Being hit or losing a heart. */
  hurt() {
    this.effect((buses, at) => stingers.hurt(buses, at), false);
  }

  /** A spell, a throw, a launch. */
  magic() {
    this.effect((buses, at) => stingers.magic(buses, at, this.tonic), false);
  }

  /** Twinkles in the key, for collecting a star or a gem. */
  sparkle(count = 5) {
    this.effect((buses, at) => stingers.sparkle(buses, at, this.tonic, count));
  }

  /** Applause on its own, for a good answer that deserves a crowd. */
  applause(seconds = 1.6) {
    this.effect((buses, at) => stingers.applause(buses, at, seconds, 0.8));
  }

  private later(run: () => void, ms: number) {
    clearTimeout(this.resumeTimer);
    this.resumeTimer = setTimeout(() => {
      // Only if nothing else has started or stopped the music in the meantime.
      if (!this.destroyed && !this.wanted) run();
    }, ms);
  }

  private sting(play: (buses: Buses, at: number, tonic: number) => number): number {
    const tonic = this.tonic;
    // A new fanfare supersedes any tune still waiting to come back after the last one.
    clearTimeout(this.resumeTimer);
    this.wanted = undefined;
    this.stopBand(0.25);
    const buses = this.output();
    if (!buses) return 0;
    if (buses.context.state !== 'running')
      void this.engine
        .get()
        ?.context.resume()
        .catch(() => undefined);
    return Math.round(play(buses, buses.context.currentTime + 0.05, tonic) * 1000);
  }

  private effect(play: (buses: Buses, at: number) => void, duck = true) {
    const buses = this.output();
    if (!buses) return;
    if (buses.context.state !== 'running') {
      // Usually this runs inside a tap, which lets the context start.
      void this.engine
        .get()
        ?.context.resume()
        .catch(() => undefined);
      return;
    }
    if (duck) this.engine.duck(0.6, 0.5);
    play(buses, buses.context.currentTime + 0.02);
  }

  /** The engine's buses with effects routed through this game's channel, or undefined if muted. */
  private output(): Buses | undefined {
    const buses = this.engine.get();
    if (!buses || !this.engine.effectsOn || this.destroyed) return undefined;
    if (!this.channel || this.channel.context !== buses.context) {
      const node = buses.context.createGain();
      node.connect(buses.effects);
      this.channel = { node, context: buses.context };
    }
    return { ...buses, effects: this.channel.node };
  }

  /** Fades out a fanfare still ringing when the game is left; the shared context stays open. */
  private closeChannel() {
    const channel = this.channel;
    this.channel = undefined;
    if (!channel) return;
    const { node, context } = channel;
    const now = context.currentTime;
    node.gain.cancelScheduledValues(now);
    node.gain.setValueAtTime(node.gain.value, now);
    node.gain.linearRampToValueAtTime(0, now + 0.3);
    setTimeout(() => node.disconnect(), 400);
  }

  private sync() {
    if (this.destroyed || this.paused || !this.wanted || !this.engine.musicOn) return;
    const buses = this.engine.get();
    if (!buses) return;
    const tune = this.wanted;
    if (this.band && this.current === tune) {
      // A player whose recording did not arrive gets another chance every round.
      if (typeof tune !== 'string') void buses.synth.recorded.load(compiledScore(tune).instruments);
      return;
    }
    if (typeof tune === 'string') {
      this.current = tune;
      this.begin(new Band(buses, theme(tune)));
      void buses.synth.recorded.load(EFFECT_PLAYERS);
      return;
    }
    const score = compiledScore(tune);
    const { recorded } = buses.synth;
    // The tune first, then what fanfares and effects are played with.
    void recorded.load(score.instruments).then(() => {
      if (this.destroyed) return;
      recorded.keepOnly([...score.instruments, ...EFFECT_PLAYERS]);
      void recorded.load(EFFECT_PLAYERS);
      // By now the child may have moved on, paused or switched the music off.
      if (this.paused || this.wanted !== tune || !this.engine.musicOn || this.band) return;
      this.current = tune;
      this.begin(new Ensemble(buses, score));
    });
  }

  private begin(band: Band | Ensemble) {
    this.band = band;
    if (this.hurried) band.setTempo(1.15);
    band.start(0.8, this.hurried ? 2 : this.level);
  }

  private stopBand(fade: number) {
    this.band?.stop(fade);
    this.band = undefined;
    this.current = undefined;
  }
}

/** Keeps fanfares in a comfortable register whatever octave the theme's tonic is in. */
const normalise = (tonic: number) => 60 + ((((tonic - 60) % 12) + 12) % 12);
