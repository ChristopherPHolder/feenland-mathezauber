import { Injectable } from '@angular/core';
import { SoundEffects } from '../../shared/sound-effects';
export type RaceSound =
  | 'count'
  | 'go'
  | 'gallop'
  | 'rainbow'
  | 'stumble'
  | 'overtake'
  | 'win'
  | 'finish'
  | 'pick'
  | 'buy';
/** Component-scoped so leaving the race releases the audio context. Shares the effects preference. */
@Injectable()
export class RaceSounds extends SoundEffects {
  private nextStart = 0;
  /** Creates or resumes the context inside a user gesture so later cues are allowed to play. */
  unlock() {
    // An empty cue: scheduling creates and resumes the context while still inside the gesture.
    this.schedule(() => undefined);
  }
  play(kind: RaceSound) {
    // A new answer cue replaces stale feedback; fanfares queue after the cue.
    if (
      kind === 'gallop' ||
      kind === 'stumble' ||
      kind === 'count' ||
      kind === 'go' ||
      kind === 'pick'
    )
      this.silence();
    this.schedule((context, at) => this.cue(context, kind, at));
  }
  private cue(context: AudioContext, kind: RaceSound, at: number) {
    const notes: Record<RaceSound, readonly number[]> = {
      count: [440],
      go: [660, 880],
      gallop: [523, 659, 784],
      rainbow: [659, 784, 988, 1319],
      stumble: [262, 175],
      overtake: [784, 1047],
      win: [523, 659, 784, 1047, 1319],
      finish: [392, 494, 587, 784],
      // The Stable: a bright two-note blip for a change, a little fanfare for a purchase.
      pick: [880, 1175],
      buy: [784, 988, 1175, 1568],
    };
    const answer = kind === 'gallop' || kind === 'stumble' || kind === 'pick';
    const step = answer ? 0.12 : kind === 'count' || kind === 'go' ? 0.2 : 0.14;
    const length = answer ? 0.13 : kind === 'count' ? 0.18 : 0.3;
    const start = Math.max(at, this.nextStart);
    notes[kind].forEach((frequency, index) =>
      this.tone(context, frequency, length, start + index * step, kind === 'stumble'),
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
