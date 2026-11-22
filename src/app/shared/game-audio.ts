import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import type { ThemeName } from '../core/audio/themes';
import { Locale } from '../core/messages';
import { PlaytestStore } from '../core/playtest-store';
import { GameMusic } from './game-music';

export type GameEffect = 'cast' | 'correct' | 'wrong' | 'damage' | 'complete' | 'lost';

/**
 * Music, effects and optional speech for the castle and the number wall. Component-scoped, and
 * needs `GameMusic` provided next to it, so leaving the game always releases audio and speech.
 */
@Injectable()
export class GameAudio {
  private readonly window = inject(DOCUMENT).defaultView;
  private readonly settings = inject(PlaytestStore);
  private readonly music = inject(GameMusic);
  private started = false;
  private paused = false;
  private theme: ThemeName = 'castle';
  private locale: Locale = 'en';
  readonly canSpeak = signal(false);
  private readonly voicesChanged = () => this.updateVoice(this.locale);
  constructor() {
    this.window?.speechSynthesis?.addEventListener('voiceschanged', this.voicesChanged);
    inject(DestroyRef).onDestroy(() => {
      this.window?.speechSynthesis?.cancel();
      this.window?.speechSynthesis?.removeEventListener('voiceschanged', this.voicesChanged);
    });
  }
  updateVoice(locale: Locale) {
    this.locale = locale;
    this.canSpeak.set(!!this.voice());
  }
  private voice() {
    return this.window?.speechSynthesis
      ?.getVoices()
      .find((voice) => voice.lang.toLowerCase().split('-')[0] === this.locale);
  }
  /** Starts (or resumes) the game's tune; call it from the Play tap. */
  start(theme: ThemeName = this.theme) {
    this.theme = theme;
    this.started = true;
    this.paused = false;
    this.music.play(theme, 1);
    this.music.resume();
  }
  /** Applies changed sound switches. Music follows its switch by itself. */
  sync() {
    if (!this.settings.audio().speech) this.window?.speechSynthesis?.cancel();
  }
  /** Raises or calms the band: 0 calm, 1 playing, 2 a streak or the last stretch. */
  intensity(level: number) {
    this.music.intensity(level);
  }
  /** The troll is close or the ring is nearly empty: the band speeds up. */
  hurry(on: boolean) {
    this.music.hurry(on && this.started && !this.paused);
  }
  /** One clock tick in the last seconds of a timer. */
  tick(urgent = false) {
    if (this.started && !this.paused) this.music.tick(urgent);
  }
  speak(text: string, whilePaused = false) {
    const voice = this.voice();
    if (!this.started || (this.paused && !whilePaused) || !this.settings.audio().speech || !voice)
      return;
    const synth = this.window?.speechSynthesis;
    synth?.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = 0.88;
    utterance.onerror = (event) => {
      // Starting another line or pausing deliberately cancels the previous line.
      if (event.error !== 'interrupted' && event.error !== 'canceled') this.canSpeak.set(false);
    };
    synth?.speak(utterance);
  }
  /** `streak` lifts the right-answer chime; `stars` sizes the `complete` fanfare. */
  effect(kind: GameEffect, { streak = 0, stars = 2 } = {}) {
    if (!this.started || this.paused) return;
    switch (kind) {
      case 'cast':
        this.music.magic();
        break;
      case 'correct':
        this.music.correct(streak);
        break;
      case 'wrong':
        this.music.wrong();
        break;
      case 'damage':
        this.music.hurt();
        break;
      case 'complete':
        this.music.win(stars, 'resume');
        break;
      case 'lost':
        this.music.lose();
        break;
    }
  }
  /** The big finish: the fanfare, then quiet for the result card. */
  finish(stars: number) {
    if (!this.started) return 0;
    return stars > 0 ? this.music.win(stars) : this.music.nearly();
  }
  pause() {
    this.paused = true;
    this.music.pause();
    this.window?.speechSynthesis?.cancel();
  }
}
