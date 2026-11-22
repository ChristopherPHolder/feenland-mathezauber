import { Injectable } from '@angular/core';
import { SoundEffects } from '../../shared/sound-effects';

export type DuelSound = 'start' | 'attack' | 'critical' | 'giggle' | 'zap' | 'win' | 'nap';

const NOTES: Readonly<Record<DuelSound, readonly number[]>> = {
  start: [392, 523, 659],
  attack: [523, 784],
  critical: [523, 784, 1047, 1319],
  giggle: [880, 784, 880],
  zap: [220, 165, 131],
  win: [523, 659, 784, 1047, 1319],
  nap: [392, 330, 262],
};

/** Little synth jingles for the duel. Component-scoped; shares the sound-effects switch. */
@Injectable()
export class DuelSounds extends SoundEffects {
  play(kind: DuelSound) {
    this.schedule((context, start) => this.cue(context, kind, start));
  }

  private cue(context: AudioContext, kind: DuelSound, start: number) {
    const quick = kind === 'giggle' || kind === 'attack';
    const step = quick ? 0.08 : 0.11;
    NOTES[kind].forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = kind === 'zap' || kind === 'nap' ? 'triangle' : 'sine';
      oscillator.frequency.value = frequency;
      const at = start + index * step;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(0.08, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.24);
      oscillator.connect(gain);
      gain.connect(context.destination);
      this.track(oscillator);
      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };
      oscillator.start(at);
      oscillator.stop(at + 0.26);
    });
  }
}
