import { DOCUMENT } from '@angular/common';
import { computed, DestroyRef, effect, inject, Injectable, signal } from '@angular/core';
import { AudioEngine } from '../../core/audio/audio-engine';
import { LocaleService } from '../../core/locale';
import { Locale } from '../../core/messages';
import { PlaytestStore } from '../../core/playtest-store';

const KEY = 'feenland.market-voice.v1';

/**
 * Roughly how long Olli takes to say `text`, in seconds, so the music can step back for it:
 * about 13 characters a second at Olli's pace, plus a breath.
 */
export function speakingSeconds(text: string) {
  return Math.min(10, 0.5 + text.length / 13);
}

/** The market pays in euros, so Olli prefers a voice from a euro country. */
const VOICE_TAGS: Record<Locale, string> = {
  en: 'en-GB',
  de: 'de-DE',
  es: 'es-ES',
  fr: 'fr-FR',
};

interface VoiceLike {
  readonly lang: string;
  readonly localService?: boolean;
  readonly default?: boolean;
}

/**
 * The voice Olli reads with: one for the child's language, the euro-country accent first,
 * then voices on the device (they work offline), then the system's default. Undefined when
 * the device has no voice for the language, so Olli stays quiet rather than reading German
 * in an English voice.
 */
export function pickVoice<V extends VoiceLike>(
  voices: readonly V[],
  locale: Locale,
): V | undefined {
  const tag = VOICE_TAGS[locale].toLowerCase();
  const lang = (voice: V) => voice.lang.toLowerCase().replace('_', '-');
  const rank = (voice: V) =>
    (lang(voice) === tag ? 4 : 0) + (voice.localService ? 2 : 0) + (voice.default ? 1 : 0);
  return voices
    .filter((voice) => lang(voice).split('-')[0] === locale)
    .reduce<V | undefined>(
      (best, voice) => (!best || rank(voice) > rank(best) ? voice : best),
      undefined,
    );
}

/**
 * Olli reads the market aloud with the Web Speech API, so children who cannot read yet can
 * shop alone. It speaks only what it is given, follows the effects switch, has its own
 * switch, and is silent where the browser has no speech. Component-scoped, so leaving the
 * market stops Olli mid-sentence.
 */
@Injectable()
export class MarketVoice {
  private readonly document = inject(DOCUMENT);
  private readonly settings = inject(PlaytestStore);
  private readonly locale = inject(LocaleService).locale;
  private readonly engine = inject(AudioEngine);
  private readonly synth = this.speechSynthesis();
  private readonly voices = signal<readonly SpeechSynthesisVoice[]>(this.loadVoices());
  private readonly voicesChanged = () => this.voices.set(this.loadVoices());

  /** The market's own read-aloud switch, on unless a grown-up turned it off. */
  readonly on = signal(this.read());
  private readonly voice = computed(() => pickVoice(this.voices(), this.locale()));
  /**
   * Speech exists and has a voice for the language. While the list is still loading (Safari
   * fills it late), the language tag alone picks the voice.
   */
  readonly available = computed(() => !!this.synth && (!this.voices().length || !!this.voice()));
  readonly enabled = computed(() => this.available() && this.on() && this.settings.audio().effects);

  constructor() {
    this.synth?.addEventListener?.('voiceschanged', this.voicesChanged);
    effect(() => {
      this.locale();
      if (!this.enabled()) this.stop();
    });
    inject(DestroyRef).onDestroy(() => {
      this.stop();
      this.synth?.removeEventListener?.('voiceschanged', this.voicesChanged);
    });
  }

  toggle() {
    this.on.update((on) => !on);
    try {
      this.document.defaultView?.localStorage.setItem(KEY, String(this.on()));
    } catch {
      /* The switch lasts for this visit. */
    }
  }

  /** Says the line, cutting off whatever Olli was saying before. */
  say(text: string) {
    if (!text || !this.enabled() || !this.synth) return;
    try {
      const Utterance = this.document.defaultView?.SpeechSynthesisUtterance;
      if (!Utterance) return;
      this.synth.cancel();
      const utterance = new Utterance(text);
      const voice = this.voice();
      if (voice) utterance.voice = voice;
      utterance.lang = voice?.lang ?? VOICE_TAGS[this.locale()];
      utterance.rate = 0.92;
      utterance.pitch = 1.1;
      this.synth.speak(utterance);
      // The musette steps back while Olli talks.
      this.engine.duck(speakingSeconds(text), 0.35);
    } catch {
      /* Reading aloud is a help; the game plays the same without it. */
    }
  }

  stop() {
    try {
      this.synth?.cancel();
    } catch {
      /* Nothing was being said. */
    }
  }

  private speechSynthesis(): SpeechSynthesis | undefined {
    try {
      return this.document.defaultView?.speechSynthesis ?? undefined;
    } catch {
      return undefined;
    }
  }

  private loadVoices(): readonly SpeechSynthesisVoice[] {
    try {
      return this.synth?.getVoices() ?? [];
    } catch {
      return [];
    }
  }

  private read() {
    try {
      return this.document.defaultView?.localStorage.getItem(KEY) !== 'false';
    } catch {
      return true;
    }
  }
}
