import { Injectable } from '@angular/core';
import { SoundEffects } from '../../shared/sound-effects';
export type CrocodileSound =
  | 'start'
  | 'chomp'
  | 'wrong'
  | 'win'
  | 'splash'
  | 'combo'
  | 'frenzy'
  | 'golden'
  | 'boss'
  | 'hat'
  | 'swoop'
  | 'steal'
  | 'shoo';
/** Component-scoped so leaving the game releases the audio context. Shares the effects preference. */
@Injectable()
export class CrocodileSounds extends SoundEffects {
  private nextStart = 0;
  play(kind: CrocodileSound) {
    // A new answer replaces stale feedback; reward jingles follow the answer cue.
    if (kind === 'chomp' || kind === 'splash' || kind === 'wrong' || kind === 'start')
      this.silence();
    this.schedule((context, at) => this.cue(context, kind, at));
  }
  private cue(context: AudioContext, kind: CrocodileSound, at: number) {
    const notes: Record<CrocodileSound, readonly number[]> = {
      start: [523, 784],
      chomp: [523, 659, 784],
      wrong: [262, 175],
      win: [523, 659, 784, 1047],
      splash: [659, 784, 1047],
      combo: [659, 880],
      frenzy: [659, 880, 1109, 1319],
      golden: [1047, 1319, 1568],
      boss: [110, 98, 87, 110],
      hat: [784, 988, 1175, 1568],
      swoop: [440, 494],
      steal: [392, 311, 262],
      shoo: [988, 1319],
    };
    const answer = kind === 'chomp' || kind === 'splash' || kind === 'wrong';
    const step = answer ? 0.16 : kind === 'boss' ? 0.22 : 0.13;
    const length = answer ? 0.14 : kind === 'boss' ? 0.4 : 0.3;
    const start = Math.max(at, this.nextStart);
    notes[kind].forEach((frequency, index) =>
      this.tone(context, frequency, length, start + index * step, kind === 'wrong'),
    );
    this.nextStart = start + (notes[kind].length - 1) * step + length + 0.06;
  }
  protected override silence() {
    super.silence();
    this.nextStart = 0;
  }
  private tone(
    context: AudioContext,
    frequency: number,
    duration: number,
    time: number,
    wrong: boolean,
  ) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = wrong || frequency < 200 ? 'triangle' : 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.07, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    this.track(oscillator);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
    oscillator.start(time);
    oscillator.stop(time + duration);
  }
}
