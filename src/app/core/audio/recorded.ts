import { midiToHz } from './notes';
import { RECORDINGS } from './recordings';

/** An instrument played from recordings (`public/sounds/`, see `scripts/instruments/`). */
export type Recorded = keyof typeof RECORDINGS;

interface Recording {
  readonly file: string;
  readonly kind: 'ring' | 'hold' | 'drum';
  readonly release: number;
  readonly rings?: boolean;
  readonly short?: string;
  readonly notes: readonly (readonly [midi: number, start: number, seconds: number])[];
}

interface Loaded {
  readonly buffer: AudioBuffer;
  /** Seconds the browser's decoder added in front (MP3 decoders differ). */
  readonly late: number;
}

export interface NoteStyle {
  /** Slurred to the note before: no new attack. */
  readonly legato?: boolean;
  /** Seconds to swell in, for soft pads. */
  readonly attack?: number;
}

/** Notes shorter than this use the player's short notes, when there are some. */
const SHORT = 0.24;
/** Where the build script puts the click that every file starts with. */
const MARK = 0.05;
/** Pitched recordings hold nothing above 11 kHz: decoding them slower halves their memory. */
const PITCHED_RATE = 24000;

const info = (name: Recorded): Recording => RECORDINGS[name] as Recording;

export const isRecorded = (name: string): name is Recorded => Object.hasOwn(RECORDINGS, name);

/** The name itself and the short notes that belong to it. */
export function filesFor(names: Iterable<Recorded>): Set<Recorded> {
  const all = new Set<Recorded>();
  for (const name of names) {
    all.add(name);
    const { short } = info(name);
    if (short && isRecorded(short)) all.add(short);
  }
  return all;
}

/**
 * Real instruments, played from short recordings. Each one is a single small file that is fetched
 * the first time a game needs it. A note plays the nearest recorded one, bent to the exact pitch;
 * softer notes are darker as well as quieter, as on a real instrument.
 */
export class RecordedInstruments {
  private readonly loaded = new Map<Recorded, Loaded>();
  private readonly loading = new Map<Recorded, Promise<boolean>>();
  private readonly lastHit = new Map<Recorded, number>();

  constructor(private readonly context: BaseAudioContext) {}

  has(name: Recorded) {
    return this.loaded.has(name);
  }

  /** Fetches what is missing. False when something could not be loaded; it is tried again next time. */
  async load(names: Iterable<Recorded>): Promise<boolean> {
    const results = await Promise.all([...filesFor(names)].map((name) => this.loadOne(name)));
    return results.every(Boolean);
  }

  /** Frees every instrument that is not in `names`, so a long visit does not fill the memory. */
  keepOnly(names: Iterable<Recorded>) {
    const keep = filesFor(names);
    for (const name of [...this.loaded.keys()]) {
      if (keep.has(name)) continue;
      this.loaded.delete(name);
      this.loading.delete(name);
    }
  }

  /** Plays a note. False when the instrument is not loaded, so the caller can use another. */
  note(
    name: Recorded,
    out: AudioNode,
    time: number,
    midi: number,
    duration: number,
    velocity = 1,
    style: NoteStyle = {},
  ): boolean {
    const { short } = info(name);
    if (short && duration < SHORT && isRecorded(short) && this.has(short)) name = short;
    const sound = this.loaded.get(name);
    if (!sound) return false;
    const { kind, notes, release, rings } = info(name);
    if (kind === 'drum') return this.hit(name, out, time, velocity);
    const note = notes.reduce((best, next) =>
      Math.abs(next[0] - midi) < Math.abs(best[0] - midi) ? next : best,
    );
    // Nobody plays two notes exactly alike: a hair of detune keeps repeats alive.
    const rate = 2 ** ((midi - note[0]) / 12) * (1 + (Math.random() - 0.5) * 0.002);
    const skip = style.legato && kind === 'hold' ? 0.08 : 0;
    const length = note[2] / rate - skip;
    const attack = Math.min(
      style.attack ?? (style.legato ? 0.045 : kind === 'hold' ? 0.012 : 0.001),
      duration * 0.6,
    );
    const held = rings ? length : Math.max(attack + 0.01, Math.min(duration, length - release));
    const end = Math.min(length, held + (rings ? 0 : release * 1.5));
    const source = this.source(sound, rate);
    const tone = this.context.createBiquadFilter();
    tone.type = 'lowpass';
    tone.Q.value = 0.3;
    tone.frequency.value = Math.min(
      this.context.sampleRate / 2.2,
      Math.max(midiToHz(midi) * 2.5, 1700 * 2 ** (Math.min(1.2, velocity) * 2.6)),
    );
    const gain = this.context.createGain();
    const volume = velocity ** 1.25;
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(volume, time + attack);
    if (!rings) {
      gain.gain.setValueAtTime(volume, time + held);
      gain.gain.setTargetAtTime(0, time + held, release / 4);
    }
    source.connect(tone).connect(gain).connect(out);
    this.release(source, [tone, gain]);
    source.start(time, note[1] + sound.late + skip * rate, end * rate);
    return true;
  }

  /** Plays a drum hit; repeats take turns between its recordings. `tune` bends it, in semitones. */
  hit(name: Recorded, out: AudioNode, time: number, velocity = 1, tune = 0): boolean {
    const sound = this.loaded.get(name);
    if (!sound) return false;
    const { notes } = info(name);
    let pick = Math.floor(Math.random() * notes.length);
    if (notes.length > 1 && pick === this.lastHit.get(name)) pick = (pick + 1) % notes.length;
    this.lastHit.set(name, pick);
    const [, start, seconds] = notes[pick];
    const rate = 2 ** (tune / 12) * (1 + (Math.random() - 0.5) * 0.02);
    const source = this.source(sound, rate);
    const gain = this.context.createGain();
    gain.gain.value = velocity ** 1.25;
    source.connect(gain).connect(out);
    this.release(source, [gain]);
    source.start(time, start + sound.late, seconds);
    return true;
  }

  private source(sound: Loaded, rate: number) {
    const source = this.context.createBufferSource();
    source.buffer = sound.buffer;
    source.playbackRate.value = rate;
    return source;
  }

  private release(source: AudioScheduledSourceNode, nodes: readonly AudioNode[]) {
    source.onended = () => {
      source.disconnect();
      for (const node of nodes) node.disconnect();
    };
  }

  private loadOne(name: Recorded): Promise<boolean> {
    let loading = this.loading.get(name);
    if (!loading) {
      loading = this.fetch(name).catch(() => {
        this.loading.delete(name);
        return false;
      });
      this.loading.set(name, loading);
    }
    return loading;
  }

  private async fetch(name: Recorded) {
    if (typeof this.context.decodeAudioData !== 'function') return false;
    const { file, kind } = info(name);
    const response = await fetch(`/sounds/${file}`);
    if (!response.ok) throw new Error(`${response.status} for ${file}`);
    const bytes = await response.arrayBuffer();
    const buffer = await this.decode(bytes, kind === 'drum');
    this.loaded.set(name, { buffer, late: markOf(buffer) - MARK });
    return true;
  }

  private async decode(bytes: ArrayBuffer, full: boolean) {
    if (!full && typeof OfflineAudioContext !== 'undefined') {
      try {
        // Decoding hands the bytes over, so keep a copy for the second try.
        const slower = new OfflineAudioContext(1, 1, PITCHED_RATE);
        return await slower.decodeAudioData(bytes.slice(0));
      } catch {
        // An older browser that refuses the lower rate.
      }
    }
    return this.context.decodeAudioData(bytes);
  }
}

/** When the click at the start of a file sounds, in seconds. */
function markOf(buffer: AudioBuffer) {
  const data = buffer.getChannelData(0);
  const reach = Math.min(data.length, Math.floor(buffer.sampleRate * 0.2));
  for (let i = 0; i < reach; i++) {
    if (Math.abs(data[i]) > 0.2) return i / buffer.sampleRate;
  }
  return MARK;
}
