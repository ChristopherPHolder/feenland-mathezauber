import type { Score } from './score';

/**
 * A stand-in AudioContext for specs (jsdom has no Web Audio). Every `create*` call returns a
 * node that accepts the calls the synth makes and records what was started, so a spec can check
 * that a sound played, at what time and at which frequencies.
 *
 * ```ts
 * const audio = fakeAudio();
 * vi.stubGlobal('AudioContext', audio.AudioContext);
 * … play something …
 * expect(audio.started().length).toBeGreaterThan(0);
 * ```
 *
 * Recorded instruments stay away, so effects play on the synthesiser, unless the spec asks for
 * `fakeAudio({ recordings: true })` and stubs `fetch` with `recordingFiles`.
 */
export interface FakeStart {
  readonly kind: string;
  readonly time: number;
  /** The oscillator frequency when it started (undefined for noise and buffers). */
  readonly frequency?: number;
}

export interface FakeAudio {
  readonly AudioContext: new () => unknown;
  /** Every context created so far. */
  readonly contexts: FakeContext[];
  /** Every oscillator and buffer source started in any context. */
  started(): FakeStart[];
  /** Started oscillators' frequencies, in start order. */
  frequencies(): number[];
}

export interface FakeContext {
  state: 'running' | 'suspended' | 'closed';
  currentTime: number;
  readonly sampleRate: number;
  readonly destination: object;
  readonly starts: FakeStart[];
  resume(): Promise<void>;
  suspend(): Promise<void>;
  close(): Promise<void>;
}

function param(initial = 0) {
  const p = {
    value: initial,
    setValueAtTime(value: number) {
      p.value = value;
      return p;
    },
    linearRampToValueAtTime: () => p,
    exponentialRampToValueAtTime: () => p,
    setTargetAtTime: () => p,
    cancelScheduledValues: () => p,
  };
  return p;
}

function node(context: FakeContext, kind: string) {
  const self: Record<string, unknown> = {
    connect: (target: unknown) => target,
    disconnect: () => undefined,
    onended: null,
    type: 'sine',
    buffer: null,
    frequency: param(440),
    detune: param(),
    playbackRate: param(1),
    gain: param(1),
    Q: param(1),
    pan: param(),
    offset: param(1),
    threshold: param(),
    knee: param(),
    ratio: param(),
    attack: param(),
    release: param(),
    start(time = 0) {
      context.starts.push({
        kind,
        time,
        frequency:
          kind === 'oscillator' ? (self['frequency'] as { value: number }).value : undefined,
      });
    },
    stop: () => undefined,
  };
  return self;
}

/** A `fetch` that finds every recording. */
export const recordingFiles = async () => new Response(new ArrayBuffer(8));

export function fakeAudio({ recordings = false } = {}): FakeAudio {
  const contexts: FakeContext[] = [];
  class FakeAudioContext {
    constructor() {
      const createBuffer = (channels: number, length: number) => ({
        length,
        sampleRate: 8000,
        getChannelData: () => new Float32Array(length),
        numberOfChannels: channels,
      });
      const context: FakeContext & Record<string, unknown> = {
        state: 'running',
        currentTime: 10,
        sampleRate: 8000,
        destination: {},
        starts: [],
        resume: async () => {
          context.state = 'running';
        },
        suspend: async () => {
          context.state = 'suspended';
        },
        close: async () => {
          context.state = 'closed';
        },
        createBuffer,
      };
      for (const kind of [
        'Oscillator',
        'Gain',
        'BiquadFilter',
        'BufferSource',
        'StereoPanner',
        'ConstantSource',
        'DynamicsCompressor',
        'Convolver',
      ]) {
        const label = kind === 'BufferSource' ? 'buffer' : kind.toLowerCase();
        context[`create${kind}`] = () => node(context, label);
      }
      if (recordings) {
        context['decodeAudioData'] = async () => createBuffer(1, 8000);
      }
      contexts.push(context);
      return context;
    }
  }
  const started = () => contexts.flatMap((context) => context.starts);
  return {
    AudioContext: FakeAudioContext,
    contexts,
    started,
    frequencies: () =>
      started()
        .filter((start) => start.kind === 'oscillator')
        .map((start) => start.frequency!),
  };
}

/** A tune for specs: one harp, in D minor. */
export const SPEC_TUNE: Score = {
  bpm: 120,
  stepsPerBar: 4,
  stepsPerBeat: 2,
  tonic: 62,
  minor: true,
  parts: { harp: { instrument: 'harp', as: 'arp', pattern: '0123' } },
  sections: { A: { chords: 'Dm | Gm' } },
  form: ['A'],
};
