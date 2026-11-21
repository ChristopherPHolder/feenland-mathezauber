import { DestroyRef, inject, Injectable } from '@angular/core';
import { PlaytestStore } from '../fairy-defense/playtest-store';
import { Denomination, EURO, isNote } from './market-money';

export type MarketSound =
  | 'start'
  | 'coin'
  | 'back'
  | 'till'
  | 'nope'
  | 'slip'
  | 'chime'
  | 'putBack'
  | 'sunset'
  | 'think'
  | 'win';

interface Voice {
  readonly notes: readonly number[];
  readonly step: number;
  readonly length: number;
  readonly wave: OscillatorType;
  /** Each note slides to this share of its pitch, for boings and whooshes. */
  readonly slide?: number;
  /** Half as loud, for sounds that should not startle. */
  readonly soft?: boolean;
}

const voices: Record<MarketSound, Voice> = {
  start: { notes: [523, 659, 784], step: 0.1, length: 0.25, wave: 'sine' },
  coin: { notes: [1976, 2637], step: 0.05, length: 0.12, wave: 'triangle' },
  back: { notes: [1760, 1319], step: 0.05, length: 0.1, wave: 'triangle' },
  till: { notes: [1568, 2093, 2637], step: 0.07, length: 0.4, wave: 'sine' },
  nope: { notes: [440, 392], step: 0.12, length: 0.2, wave: 'triangle' },
  slip: { notes: [392, 349], step: 0.14, length: 0.24, wave: 'triangle' },
  chime: { notes: [784, 988, 1175], step: 0.09, length: 0.3, wave: 'sine' },
  putBack: { notes: [523, 392], step: 0.1, length: 0.18, wave: 'sine', slide: 0.8 },
  sunset: { notes: [659, 587, 523, 440], step: 0.18, length: 0.4, wave: 'sine' },
  /** A soft two-note "hmm?" when the guide halo comes back after a quiet while. */
  think: { notes: [659, 880], step: 0.16, length: 0.45, wave: 'sine', soft: true },
  win: { notes: [523, 659, 784, 1047, 1319], step: 0.12, length: 0.32, wave: 'sine' },
};

/**
 * Semitones a coin's clink moves from the 1 € coin's: small coins ring higher, the 2 € coin
 * lower, so a child hears which coin went down.
 */
export function clinkLift(value: Denomination): number {
  return Math.round(Math.log2(EURO / value) * 4);
}

/**
 * Synthesized market sounds: coin clinks pitched by value, a paper rustle for notes, the
 * till's ka-ching, a soft "not quite", a chime
 * that climbs with the streak, a falling tune at sunset and a jingle at the end.
 * Component-scoped so leaving the game releases the audio context; it follows the effects
 * switch and unlocks on the first tap (the start button).
 */
@Injectable()
export class MarketSounds {
  private readonly settings = inject(PlaytestStore);
  private context?: AudioContext;
  private readonly playing = new Set<AudioScheduledSourceNode>();
  private noise?: AudioBuffer;
  private destroyed = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.silence();
      void this.context?.close().catch(() => undefined);
    });
  }

  get enabled() {
    return this.settings.audio().effects;
  }

  toggle() {
    this.settings.toggle('effects');
    if (!this.enabled) this.silence();
  }

  /** `lift` raises the pitch by semitones, so the chime climbs with the streak. */
  play(kind: MarketSound, lift = 0) {
    if (!this.enabled || this.destroyed || typeof AudioContext === 'undefined') return;
    void this.schedule(kind, lift).catch(() => undefined);
  }

  /** A coin clinks at its own pitch; a note rustles. `back` is the softer sound of taking it back. */
  money(value: Denomination, back = false) {
    if (isNote(value)) return this.rustle(back);
    this.play(back ? 'back' : 'coin', clinkLift(value));
  }

  private rustle(back: boolean) {
    if (!this.enabled || this.destroyed || typeof AudioContext === 'undefined') return;
    void this.scheduleRustle(back).catch(() => undefined);
  }

  /** Filtered noise in two quick crinkles, like a note being laid down (or picked up). */
  private async scheduleRustle(back: boolean) {
    const context = await this.running();
    if (!context) return;
    this.noise ??= this.noiseBuffer(context);
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = this.noise;
    filter.type = 'bandpass';
    filter.frequency.value = back ? 2400 : 3200;
    filter.Q.value = 0.9;
    const start = context.currentTime + 0.02;
    const peak = back ? 0.08 : 0.12;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(peak / 4, start + 0.07);
    gain.gain.linearRampToValueAtTime(peak * 0.8, start + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);
    source.connect(filter).connect(gain).connect(context.destination);
    this.track(source, () => {
      filter.disconnect();
      gain.disconnect();
    });
    source.start(start);
    source.stop(start + 0.26);
  }

  private noiseBuffer(context: AudioContext) {
    const buffer = context.createBuffer(
      1,
      Math.round(context.sampleRate * 0.3),
      context.sampleRate,
    );
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  private async running() {
    this.context ??= new AudioContext();
    const context = this.context;
    if (context.state !== 'running') await context.resume();
    if (this.destroyed || !this.enabled || context.state !== 'running') return undefined;
    return context;
  }

  private track(node: AudioScheduledSourceNode, cleanup: () => void) {
    this.playing.add(node);
    node.onended = () => {
      this.playing.delete(node);
      node.disconnect();
      cleanup();
    };
  }

  private async schedule(kind: MarketSound, lift: number) {
    const context = await this.running();
    if (!context) return;
    const voice = voices[kind];
    const shift = 2 ** (Math.max(-12, Math.min(lift, 12)) / 12);
    const start = context.currentTime + 0.02;
    voice.notes.forEach((frequency, index) =>
      this.tone(context, voice, frequency * shift, start + index * voice.step),
    );
  }

  private silence() {
    for (const voice of this.playing) voice.stop();
    this.playing.clear();
  }

  private tone(context: AudioContext, voice: Voice, frequency: number, time: number) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = voice.wave;
    oscillator.frequency.setValueAtTime(frequency, time);
    if (voice.slide)
      oscillator.frequency.exponentialRampToValueAtTime(
        frequency * voice.slide,
        time + voice.length,
      );
    const peak = (voice.wave === 'square' ? 0.03 : 0.07) * (voice.soft ? 0.5 : 1);
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, time + voice.length);
    oscillator.connect(gain);
    gain.connect(context.destination);
    this.track(oscillator, () => gain.disconnect());
    oscillator.start(time);
    oscillator.stop(time + voice.length);
  }
}
