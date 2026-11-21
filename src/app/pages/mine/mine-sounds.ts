import { DestroyRef, inject, Injectable } from '@angular/core';
import { PlaytestStore } from '../fairy-defense/playtest-store';

export type MineSound =
  | 'start'
  | 'clink'
  | 'tick'
  | 'pour'
  | 'fuse'
  | 'crack'
  | 'pay'
  | 'bell'
  | 'bump'
  | 'slip'
  | 'out'
  | 'chime'
  | 'lode'
  | 'win';

interface Voice {
  readonly notes: readonly number[];
  readonly step: number;
  readonly length: number;
  readonly wave: OscillatorType;
  /** Each note slides to this share of its pitch, for boings and whooshes. */
  readonly slide?: number;
}

const voices: Record<MineSound, Voice> = {
  start: { notes: [392, 523, 659], step: 0.1, length: 0.25, wave: 'sine' },
  clink: { notes: [1568, 2093], step: 0.04, length: 0.12, wave: 'sine' },
  tick: { notes: [880], step: 0.05, length: 0.08, wave: 'triangle', slide: 0.7 },
  pour: { notes: [1319, 1175, 1568, 1397, 1760], step: 0.05, length: 0.12, wave: 'sine' },
  fuse: { notes: [523, 784, 1047, 1568], step: 0.06, length: 0.3, wave: 'sine', slide: 1.06 },
  crack: { notes: [220, 1760, 1568, 1319], step: 0.05, length: 0.16, wave: 'triangle' },
  pay: { notes: [988, 784], step: 0.07, length: 0.14, wave: 'sine' },
  bell: { notes: [1319, 988], step: 0.16, length: 0.45, wave: 'sine' },
  bump: { notes: [196, 147], step: 0.1, length: 0.2, wave: 'triangle', slide: 0.6 },
  slip: { notes: [392, 349], step: 0.14, length: 0.24, wave: 'triangle' },
  out: { notes: [523, 392, 262], step: 0.12, length: 0.3, wave: 'sine', slide: 0.8 },
  chime: { notes: [784, 988, 1175], step: 0.09, length: 0.3, wave: 'sine' },
  lode: { notes: [1047, 1319, 1568, 2093, 2637], step: 0.07, length: 0.35, wave: 'sine' },
  win: { notes: [523, 659, 784, 1047, 1319], step: 0.12, length: 0.32, wave: 'sine' },
};

/**
 * Synthesized mine sounds: gems clinking into the cart, a pour, the bright snap of a fuse, the
 * crack of a bar, the order bell, a bump, the lantern going out, a chime that climbs with the
 * streak, the mother lode and a jingle.
 * Component-scoped so leaving the game releases the audio context; it follows the effects
 * switch and unlocks on the first tap (the start button).
 */
@Injectable()
export class MineSounds {
  private readonly settings = inject(PlaytestStore);
  private context?: AudioContext;
  private readonly playing = new Set<OscillatorNode>();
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
  play(kind: MineSound, lift = 0) {
    if (!this.enabled || this.destroyed || typeof AudioContext === 'undefined') return;
    void this.schedule(kind, lift).catch(() => undefined);
  }

  private async schedule(kind: MineSound, lift: number) {
    this.context ??= new AudioContext();
    const context = this.context;
    if (context.state !== 'running') await context.resume();
    if (this.destroyed || !this.enabled || context.state !== 'running') return;
    const voice = voices[kind];
    const shift = 2 ** (Math.min(lift, 12) / 12);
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
    const peak = voice.wave === 'square' ? 0.03 : 0.07;
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, time + voice.length);
    oscillator.connect(gain);
    gain.connect(context.destination);
    this.playing.add(oscillator);
    oscillator.onended = () => {
      this.playing.delete(oscillator);
      oscillator.disconnect();
      gain.disconnect();
    };
    oscillator.start(time);
    oscillator.stop(time + voice.length);
  }
}
