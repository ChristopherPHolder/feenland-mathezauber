/**
 * Runs in the browser that `render.cjs` opens: plays a score offline, exactly as the game does,
 * and hands back the samples.
 */
import { Ensemble } from '../../src/app/core/audio/ensemble';
import { createMixer } from '../../src/app/core/audio/mixer';
import { compileScore, type Score } from '../../src/app/core/audio/score';

const RATE = 44100;
const TAIL = 3;

export async function renderScore(score: Score, intensity: number) {
  const compiled = compileScore(score);
  const order = [...(score.intro ?? []), ...score.form];
  const bars = order.reduce((sum, name) => sum + compiled.sections.get(name)!.bars, 0);
  const length = (bars * score.stepsPerBar * 60) / score.stepsPerBeat / score.bpm;
  const context = new OfflineAudioContext(2, Math.ceil((length + TAIL) * RATE), RATE);
  // An offline context has everything the mixer and the ensemble use.
  const { buses } = createMixer(context as unknown as AudioContext);
  if (!(await buses.synth.recorded.load(compiled.instruments)))
    throw new Error('An instrument could not be loaded.');
  const ensemble = new Ensemble(buses, compiled);
  ensemble.cue(0.1, intensity);
  // A few seconds at a time: thousands of waiting notes would slow the rendering down.
  ensemble.scheduleUntil(TAIL);
  for (let at = 2; at < length; at += 2)
    void context.suspend(at).then(() => {
      ensemble.scheduleUntil(Math.min(length, at + TAIL));
      return context.resume();
    });
  const buffer = await context.startRendering();
  const [left, right] = [buffer.getChannelData(0), buffer.getChannelData(1)];
  const samples = new Float32Array(buffer.length * 2);
  for (let i = 0; i < buffer.length; i++) {
    samples[2 * i] = left[i];
    samples[2 * i + 1] = right[i];
  }
  await fetch('/save', { method: 'POST', body: samples.buffer });
}
