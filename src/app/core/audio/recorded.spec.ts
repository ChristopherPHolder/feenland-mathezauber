import { existsSync, readdirSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { Ensemble } from './ensemble';
import { fakeAudio, recordingFiles, type FakeAudio } from './fake-audio';
import { createMixer } from './mixer';
import { RecordedInstruments } from './recorded';
import { RECORDINGS } from './recordings';
import { compileScore } from './score';

describe('recorded instruments', () => {
  let audio: FakeAudio;
  let context: BaseAudioContext;
  beforeEach(() => {
    audio = fakeAudio({ recordings: true });
    context = new audio.AudioContext() as BaseAudioContext;
  });
  afterEach(() => vi.unstubAllGlobals());

  it('every recording has its file, and there is no file without a recording', () => {
    const files = Object.values(RECORDINGS).map((recording) => recording.file);
    for (const file of files) expect(existsSync(`public/sounds/${file}`), file).toBe(true);
    const mp3 = readdirSync('public/sounds').filter((name) => name.endsWith('.mp3'));
    expect(mp3.sort()).toEqual([...files].sort());
  });

  it('stays silent until it is loaded, and fetches each instrument once', async () => {
    const fetch = vi.fn(recordingFiles);
    vi.stubGlobal('fetch', fetch);
    const recorded = new RecordedInstruments(context);
    const out = context.createGain();
    expect(recorded.note('clarinet', out, 10, 60, 1)).toBe(false);
    expect(await recorded.load(['clarinet'])).toBe(true);
    await recorded.load(['clarinet']);
    // The clarinet brings its short notes along.
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(recorded.note('clarinet', out, 10, 60, 1)).toBe(true);
    expect(audio.started()).toHaveLength(1);
    recorded.keepOnly(['harp']);
    expect(recorded.has('clarinet')).toBe(false);
  });

  it('tries again after a file did not arrive', async () => {
    vi.stubGlobal('fetch', async () => new Response('', { status: 503 }));
    const recorded = new RecordedInstruments(context);
    expect(await recorded.load(['harp'])).toBe(false);
    vi.stubGlobal('fetch', recordingFiles);
    expect(await recorded.load(['harp'])).toBe(true);
  });

  it('an ensemble plays more the busier the game is', async () => {
    vi.stubGlobal('fetch', recordingFiles);
    const score = compileScore({
      bpm: 120,
      stepsPerBar: 4,
      stepsPerBeat: 2,
      tonic: 60,
      parts: {
        harp: { instrument: 'harp', as: 'arp', pattern: '0123' },
        horn: { instrument: 'horn', as: 'pad', from: 2 },
      },
      drums: { drum: { drum: 'framedrum', pattern: 'x.x.' } },
      sections: { A: { chords: 'C | F' } },
      form: ['A'],
    });
    const { buses } = createMixer(context);
    await buses.synth.recorded.load(score.instruments);
    const notes = [0, 1, 2].map((level) => {
      const before = audio.started().length;
      const ensemble = new Ensemble(buses, score);
      ensemble.cue(0, level);
      ensemble.scheduleUntil(1.99);
      return audio.started().length - before;
    });
    expect(notes[0]).toBe(8);
    expect(notes[1]).toBe(12);
    expect(notes[2]).toBeGreaterThan(notes[1]);
  });
});
