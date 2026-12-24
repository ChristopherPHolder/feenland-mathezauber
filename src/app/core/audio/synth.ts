import { midiToHz } from './notes';
import { RecordedInstruments, type Recorded } from './recorded';

/**
 * The sounds of the games' effects. An instrument is played from recordings once those are loaded
 * (`PLAYED_BY`), and until then by a small recipe of oscillators, filters and envelopes. The sounds
 * go to whatever node the caller passes (the engine's music or effects bus), so mixing, reverb and
 * limiting happen once.
 */
export type Instrument =
  | 'marimba'
  | 'bell'
  | 'celesta'
  | 'musicbox'
  | 'glock'
  | 'pluck'
  | 'harp'
  | 'pizz'
  | 'flute'
  | 'whistle'
  | 'brass'
  | 'horn'
  | 'strings'
  | 'pad'
  | 'accordion'
  | 'organ'
  | 'steelpan'
  | 'kalimba'
  | 'glass'
  | 'clarinet'
  | 'synthlead'
  | 'bass'
  | 'tuba'
  | 'pluckbass'
  | 'synthbass';

export type Drum =
  | 'kick'
  | 'snare'
  | 'brush'
  | 'hat'
  | 'openhat'
  | 'shaker'
  | 'clap'
  | 'tom'
  | 'lowtom'
  | 'woodblock'
  | 'tock'
  | 'triangle'
  | 'crash'
  | 'timpani'
  | 'tambourine'
  | 'snap'
  | 'conga'
  | 'anvil';

/**
 * Who plays a synthesised instrument once the recordings are there. `top` keeps effects out of the
 * piercing octaves: higher notes come down an octave.
 */
const PLAYED_BY: Readonly<
  Partial<Record<Instrument, { by: Recorded; volume?: number; top?: number }>>
> = {
  marimba: { by: 'marimba', top: 96 },
  bell: { by: 'handchimes', volume: 0.8, top: 88 },
  celesta: { by: 'handchimes', volume: 0.7, top: 91 },
  musicbox: { by: 'handchimes', volume: 0.7, top: 91 },
  glock: { by: 'handchimes', volume: 0.75, top: 89 },
  kalimba: { by: 'marimba', top: 91 },
  steelpan: { by: 'marimba', top: 91 },
  harp: { by: 'harp', top: 93 },
  pluck: { by: 'harp', top: 88 },
  pizz: { by: 'harp', volume: 0.9, top: 84 },
  clarinet: { by: 'clarinet', volume: 0.75, top: 86 },
  synthlead: { by: 'clarinet', volume: 0.75, top: 84 },
  flute: { by: 'clarinet', volume: 0.75, top: 86 },
  whistle: { by: 'clarinet', volume: 0.75, top: 84 },
  brass: { by: 'trumpet', volume: 0.7, top: 82 },
  horn: { by: 'horn', volume: 0.75, top: 77 },
};

const HIT_BY: Readonly<Partial<Record<Drum, { by: Recorded; volume?: number }>>> = {
  kick: { by: 'bassdrum' },
  lowtom: { by: 'bassdrum', volume: 0.8 },
  snare: { by: 'marchsnare', volume: 0.9 },
  tambourine: { by: 'jingles', volume: 0.6 },
  woodblock: { by: 'wood', volume: 0.9 },
  crash: { by: 'cymbal', volume: 0.9 },
  timpani: { by: 'timpano' },
};

/**
 * What fanfares and effects are played with in every game. `GameMusic` loads it after the tune;
 * until then, and where nothing can be loaded, the synthesised versions below play.
 */
export const EFFECT_PLAYERS: readonly Recorded[] = [
  ...new Set([
    ...Object.values(PLAYED_BY).map((player) => player.by),
    ...Object.values(HIT_BY).map((player) => player.by),
  ]),
  'trombone',
  'handclap',
];

/** Ears are sharpest between 2 and 5 kHz: up there a sound needs far less to be heard. */
const gentle = (frequency: number) => Math.min(1, (1200 / frequency) ** 0.9);
/** Above this a slide squeaks: from here on it climbs half as far. */
const SLIDE_BEND = 900;
const bent = (frequency: number) =>
  frequency > SLIDE_BEND ? Math.sqrt(SLIDE_BEND * frequency) : frequency;

/** Pan positions -1 (left) … 1 (right). */
type Pan = number;

export class Synth {
  private readonly plucks = new Map<string, AudioBuffer>();
  private noiseBuffer?: AudioBuffer;
  private readonly panners = new WeakMap<AudioNode, Map<number, StereoPannerNode>>();

  /** The recorded instruments of the game music. */
  readonly recorded: RecordedInstruments;

  constructor(private readonly context: BaseAudioContext) {
    this.recorded = new RecordedInstruments(context);
  }

  /** Two seconds of white noise, made once and shared by every noisy sound. */
  get noise(): AudioBuffer {
    if (!this.noiseBuffer) {
      const length = Math.floor(this.context.sampleRate * 2);
      const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buffer;
    }
    return this.noiseBuffer;
  }

  /** Plays one note. `duration` is how long the key is held; tails ring on past it. */
  note(
    instrument: Instrument,
    out: AudioNode,
    time: number,
    midi: number,
    duration: number,
    velocity = 1,
    pan: Pan = 0,
  ) {
    const f = midiToHz(midi);
    const v = Math.max(0, Math.min(1.5, velocity));
    const dest = this.panned(out, pan);
    const player = PLAYED_BY[instrument];
    if (player) {
      const pitch = player.top
        ? midi - 12 * Math.max(0, Math.ceil((midi - player.top) / 12))
        : midi;
      if (this.recorded.note(player.by, dest, time, pitch, duration, v * (player.volume ?? 1)))
        return;
    }
    switch (instrument) {
      case 'marimba':
        this.partial(dest, time, f, 0.42 * v, 0.004, Math.min(0.9, 0.35 + duration), 'sine');
        this.partial(dest, time, f * 3.93, 0.09 * v, 0.002, 0.09, 'sine');
        this.partial(dest, time, f * 10.7, 0.03 * v, 0.001, 0.03, 'sine');
        break;
      case 'bell':
        [1, 2.0, 2.76, 4.07, 5.43].forEach((ratio, i) =>
          this.partial(dest, time, f * ratio, (0.22 * v) / (i + 1) ** 1.1, 0.003, 1.8 / (i + 1)),
        );
        break;
      case 'celesta':
        this.partial(dest, time, f, 0.26 * v, 0.003, 1.1, 'sine');
        this.partial(dest, time, f * 2, 0.08 * v, 0.003, 0.5, 'sine');
        this.partial(dest, time, f * 4.2, 0.03 * v, 0.002, 0.18, 'sine');
        break;
      case 'musicbox':
        this.partial(dest, time, f, 0.24 * v, 0.002, 0.9, 'sine');
        this.partial(dest, time, f * 3.01, 0.07 * v, 0.002, 0.3, 'sine');
        this.partial(dest, time, f * 5.8, 0.03 * v, 0.001, 0.08, 'sine');
        break;
      case 'glock':
        this.partial(dest, time, f, 0.2 * v, 0.002, 1.4, 'sine');
        this.partial(dest, time, f * 2.71, 0.1 * v, 0.002, 0.5, 'sine');
        this.partial(dest, time, f * 5.15, 0.05 * v, 0.001, 0.2, 'sine');
        break;
      case 'pluck':
        this.string(dest, time, midi, 0.5 * v, 1.2, 0.5);
        break;
      case 'harp':
        this.string(dest, time, midi, 0.45 * v, 2.2, 0.35);
        break;
      case 'pizz':
        this.string(dest, time, midi, 0.55 * v, 0.35, 0.65);
        break;
      case 'kalimba':
        this.partial(dest, time, f, 0.32 * v, 0.002, 0.75, 'sine');
        this.partial(dest, time, f * 5.4, 0.06 * v, 0.001, 0.08, 'sine');
        this.partial(dest, time, f * 8.9, 0.025 * v, 0.001, 0.04, 'sine');
        break;
      case 'steelpan':
        this.partial(dest, time, f, 0.3 * v, 0.004, 0.9, 'sine', 1.015);
        this.partial(dest, time, f * 2, 0.16 * v, 0.004, 0.55, 'sine');
        this.partial(dest, time, f * 3, 0.07 * v, 0.003, 0.3, 'sine');
        this.partial(dest, time, f * 4.02, 0.04 * v, 0.003, 0.2, 'sine');
        break;
      case 'glass':
        this.sustained(dest, time, duration + 0.5, f, 0.15 * v, 0.06, 1.2, ['sine'], [0, 5]);
        this.partial(dest, time, f * 2, 0.04 * v, 0.06, 0.8, 'sine');
        break;
      case 'flute':
        this.sustained(dest, time, duration, f, 0.17 * v, 0.06, 0.12, ['triangle'], [0], {
          lowpass: f * 4,
          vibrato: 0.006,
        });
        this.breath(dest, time, f * 2, 0.025 * v, 0.12);
        break;
      case 'whistle':
        this.sustained(dest, time, duration, f, 0.15 * v, 0.03, 0.08, ['sine'], [0], {
          vibrato: 0.012,
        });
        break;
      case 'clarinet':
        this.sustained(dest, time, duration, f, 0.11 * v, 0.04, 0.1, ['square'], [0], {
          lowpass: f * 3,
          vibrato: 0.004,
        });
        break;
      case 'synthlead':
        this.sustained(
          dest,
          time,
          duration,
          f,
          0.08 * v,
          0.01,
          0.1,
          ['square', 'sawtooth'],
          [-6, 6],
          {
            lowpass: f * 5,
            vibrato: 0.005,
          },
        );
        break;
      case 'brass':
        this.sustained(
          dest,
          time,
          duration,
          f,
          0.1 * v,
          0.035,
          0.12,
          ['sawtooth', 'sawtooth'],
          [-7, 7],
          {
            lowpass: f * 7,
            filterFrom: f * 1.2,
            filterAttack: 0.07,
            vibrato: 0.003,
          },
        );
        break;
      case 'horn':
        this.sustained(
          dest,
          time,
          duration,
          f,
          0.12 * v,
          0.07,
          0.2,
          ['sawtooth', 'triangle'],
          [-4, 4],
          {
            lowpass: f * 3,
            filterFrom: f,
            filterAttack: 0.12,
          },
        );
        break;
      case 'strings':
        this.sustained(
          dest,
          time,
          duration,
          f,
          0.05 * v,
          0.18,
          0.45,
          ['sawtooth', 'sawtooth', 'sawtooth'],
          [-9, 0, 9],
          {
            lowpass: Math.min(3200, f * 5),
            vibrato: 0.004,
          },
        );
        break;
      case 'pad':
        this.sustained(
          dest,
          time,
          duration,
          f,
          0.045 * v,
          0.35,
          0.8,
          ['sawtooth', 'triangle', 'sawtooth'],
          [-12, 0, 12],
          {
            lowpass: Math.min(1600, f * 3),
          },
        );
        break;
      case 'accordion':
        this.sustained(
          dest,
          time,
          duration,
          f,
          0.06 * v,
          0.03,
          0.08,
          ['sawtooth', 'square'],
          [-10, 10],
          {
            lowpass: f * 4,
            tremolo: 5.5,
          },
        );
        break;
      case 'organ':
        this.sustained(
          dest,
          time,
          duration,
          f,
          0.07 * v,
          0.01,
          0.06,
          ['sine', 'sine', 'sine'],
          [0, 1200, 1902],
        );
        break;
      case 'bass':
        this.sustained(
          dest,
          time,
          duration * 0.92,
          f,
          0.16 * v,
          0.008,
          0.08,
          ['triangle', 'sine'],
          [0, 0],
          {
            lowpass: 900,
            decayTo: 0.55,
          },
        );
        break;
      case 'tuba':
        this.sustained(dest, time, duration * 0.85, f, 0.26 * v, 0.03, 0.08, ['sawtooth'], [0], {
          lowpass: f * 3.5,
          filterFrom: f * 1.2,
          filterAttack: 0.05,
          decayTo: 0.7,
        });
        break;
      case 'pluckbass':
        this.string(dest, time, midi, 0.8 * v, 0.7, 0.75);
        break;
      case 'synthbass':
        this.sustained(
          dest,
          time,
          duration * 0.9,
          f,
          0.16 * v,
          0.005,
          0.06,
          ['sawtooth', 'square'],
          [0, -1200],
          {
            lowpass: f * 4,
            filterFrom: f * 9,
            filterAttack: -0.12,
            decayTo: 0.6,
          },
        );
        break;
    }
  }

  /** Plays one percussion hit. */
  drum(kind: Drum, out: AudioNode, time: number, velocity = 1, pan: Pan = 0) {
    const v = Math.max(0, Math.min(1.5, velocity));
    const dest = this.panned(out, pan);
    const player = HIT_BY[kind];
    if (player && this.recorded.hit(player.by, dest, time, v * (player.volume ?? 1))) return;
    switch (kind) {
      case 'kick':
        this.sweep(dest, time, 150, 42, 0.13, 0.75 * v, 0.32);
        this.hiss(dest, time, 0.012, 3000, 0.12 * v, 'lowpass');
        break;
      case 'snare':
        this.hiss(dest, time, 0.16, 2600, 0.32 * v, 'highpass', 0.6);
        this.sweep(dest, time, 210, 160, 0.05, 0.22 * v, 0.09, 'triangle');
        break;
      case 'brush':
        this.hiss(dest, time, 0.18, 4200, 0.12 * v, 'bandpass', 0.7, 0.03);
        break;
      case 'hat':
        this.hiss(dest, time, 0.045, 8000, 0.1 * v, 'highpass');
        break;
      case 'openhat':
        this.hiss(dest, time, 0.28, 7500, 0.08 * v, 'highpass');
        break;
      case 'shaker':
        this.hiss(dest, time, 0.07, 6200, 0.08 * v, 'bandpass', 1.5, 0.018);
        break;
      case 'tambourine':
        this.hiss(dest, time, 0.16, 9000, 0.09 * v, 'bandpass', 2.5, 0.004);
        this.partial(dest, time, 5200, 0.015 * v, 0.001, 0.12, 'square');
        break;
      case 'clap':
        for (let i = 0; i < 3; i++)
          this.hiss(dest, time + i * 0.011, i === 2 ? 0.14 : 0.02, 1400, 0.3 * v, 'bandpass', 1.1);
        break;
      case 'snap':
        this.hiss(dest, time, 0.03, 2500, 0.25 * v, 'bandpass', 2);
        break;
      case 'tom':
        this.sweep(dest, time, 190, 120, 0.22, 0.5 * v, 0.35);
        break;
      case 'lowtom':
        this.sweep(dest, time, 120, 72, 0.25, 0.55 * v, 0.45);
        break;
      case 'conga':
        this.sweep(dest, time, 330, 260, 0.04, 0.35 * v, 0.22);
        this.hiss(dest, time, 0.01, 1800, 0.06 * v, 'bandpass');
        break;
      case 'woodblock':
        this.partial(dest, time, 1250, 0.3 * v, 0.001, 0.06, 'sine');
        this.hiss(dest, time, 0.012, 2500, 0.12 * v, 'bandpass', 3);
        break;
      case 'tock':
        this.partial(dest, time, 820, 0.3 * v, 0.001, 0.07, 'sine');
        this.hiss(dest, time, 0.012, 1600, 0.1 * v, 'bandpass', 3);
        break;
      case 'triangle':
        this.partial(dest, time, 2637, 0.06 * v, 0.001, 1.4, 'sine');
        this.partial(dest, time, 6740, 0.03 * v, 0.001, 0.9, 'sine');
        break;
      case 'crash':
        this.hiss(dest, time, 1.8, 6000, 0.22 * v, 'highpass', 0.5, 0.002);
        this.hiss(dest, time, 0.4, 3500, 0.08 * v, 'bandpass', 0.8);
        break;
      case 'timpani':
        this.sweep(dest, time, 98, 92, 0.6, 0.5 * v, 1.1);
        this.partial(dest, time, 98 * 1.5, 0.12 * v, 0.003, 0.6, 'sine');
        this.hiss(dest, time, 0.05, 400, 0.12 * v, 'lowpass');
        break;
      case 'anvil':
        [1, 2.4, 3.9, 6.1].forEach((ratio, i) =>
          this.partial(
            dest,
            time,
            1100 * ratio,
            (0.12 * v) / (i + 1),
            0.001,
            0.9 / (i + 1),
            'sine',
          ),
        );
        break;
    }
  }

  /** A rising or falling noise wash: whooshes, swishes and sliding trays. */
  whoosh(out: AudioNode, time: number, duration: number, from: number, to: number, volume = 0.15) {
    const source = this.context.createBufferSource();
    source.buffer = this.noise;
    const filter = this.context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(from, time);
    filter.frequency.exponentialRampToValueAtTime(to, time + duration);
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + duration * 0.45);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    source.connect(filter).connect(gain).connect(out);
    this.release(source, [filter, gain]);
    source.start(time, Math.random());
    source.stop(time + duration + 0.05);
  }

  /** A pitched slide: boings, swoops and pops. The high end is folded in, so they never squeak. */
  slide(
    out: AudioNode,
    time: number,
    duration: number,
    from: number,
    to: number,
    volume = 0.15,
    type: OscillatorType = 'sine',
    vibrato = 0,
  ) {
    const oscillator = this.context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(bent(from), time);
    oscillator.frequency.exponentialRampToValueAtTime(bent(to), time + duration);
    if (vibrato) this.wobble(oscillator, time, duration, vibrato, 18);
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + 0.01);
    gain.gain.setValueAtTime(volume, time + duration * 0.7);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    oscillator.connect(gain).connect(out);
    this.release(oscillator, [gain]);
    oscillator.start(time);
    oscillator.stop(time + duration + 0.02);
  }

  /** Filtered noise: chops, crunches, splashes, sizzles. Exposed for the games' own effects. */
  hiss(
    out: AudioNode,
    time: number,
    duration: number,
    frequency: number,
    volume: number,
    type: BiquadFilterType = 'bandpass',
    q = 1,
    attack = 0.002,
  ) {
    const source = this.context.createBufferSource();
    source.buffer = this.noise;
    const filter = this.context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + attack + duration);
    source.connect(filter).connect(gain).connect(out);
    this.release(source, [filter, gain]);
    source.start(time, Math.random() * 1.5);
    source.stop(time + attack + duration + 0.05);
  }

  /** A decaying sine (or other wave) partial: the building block of bells and mallets. */
  partial(
    out: AudioNode,
    time: number,
    frequency: number,
    volume: number,
    attack: number,
    decay: number,
    type: OscillatorType = 'sine',
    bendFrom = 1,
  ) {
    if (frequency > this.context.sampleRate / 2.2) return;
    volume *= gentle(frequency);
    const oscillator = this.context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency * bendFrom, time);
    if (bendFrom !== 1) oscillator.frequency.exponentialRampToValueAtTime(frequency, time + 0.05);
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + attack + decay);
    oscillator.connect(gain).connect(out);
    this.release(oscillator, [gain]);
    oscillator.start(time);
    oscillator.stop(time + attack + decay + 0.02);
  }

  private sweep(
    out: AudioNode,
    time: number,
    from: number,
    to: number,
    glide: number,
    volume: number,
    decay: number,
    type: OscillatorType = 'sine',
  ) {
    const oscillator = this.context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, time);
    oscillator.frequency.exponentialRampToValueAtTime(to, time + glide);
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + decay);
    oscillator.connect(gain).connect(out);
    this.release(oscillator, [gain]);
    oscillator.start(time);
    oscillator.stop(time + decay + 0.02);
  }

  /** Oscillators held for `duration`, through an optional filter, with a gentle release. */
  private sustained(
    out: AudioNode,
    time: number,
    duration: number,
    frequency: number,
    volume: number,
    attack: number,
    release: number,
    types: readonly OscillatorType[],
    detune: readonly number[],
    options: {
      lowpass?: number;
      filterFrom?: number;
      filterAttack?: number;
      vibrato?: number;
      tremolo?: number;
      decayTo?: number;
    } = {},
  ) {
    const c = this.context;
    const hold = Math.max(duration, attack + 0.02);
    const end = time + hold + release;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + attack);
    if (options.decayTo) {
      gain.gain.exponentialRampToValueAtTime(volume * options.decayTo, time + attack + 0.25);
    }
    gain.gain.setValueAtTime(volume * (options.decayTo ?? 1), time + hold);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    let input: AudioNode = gain;
    const nodes: AudioNode[] = [gain];
    if (options.lowpass) {
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = 0.8;
      const top = Math.min(options.lowpass, c.sampleRate / 2.2);
      if (options.filterFrom && options.filterAttack) {
        const settle = Math.abs(options.filterAttack);
        filter.frequency.setValueAtTime(Math.min(options.filterFrom, c.sampleRate / 2.2), time);
        filter.frequency.exponentialRampToValueAtTime(top, time + settle);
      } else {
        filter.frequency.value = top;
      }
      filter.connect(gain);
      input = filter;
      nodes.push(filter);
    }
    if (options.tremolo) {
      const lfo = c.createOscillator();
      const depth = c.createGain();
      lfo.frequency.value = options.tremolo;
      depth.gain.value = volume * 0.25;
      lfo.connect(depth).connect(gain.gain);
      lfo.start(time);
      lfo.stop(end + 0.02);
      this.release(lfo, [depth]);
    }
    gain.connect(out);
    types.forEach((type, i) => {
      const oscillator = c.createOscillator();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      oscillator.detune.value = detune[i] ?? 0;
      if (options.vibrato)
        this.wobble(oscillator, time + 0.15, hold + release, frequency * options.vibrato, 5.2);
      const voice = c.createGain();
      voice.gain.value = 1 / Math.sqrt(types.length);
      oscillator.connect(voice).connect(input);
      this.release(oscillator, i === 0 ? [voice, ...nodes] : [voice]);
      oscillator.start(time);
      oscillator.stop(end + 0.02);
    });
  }

  /** A short breathy puff at the start of wind notes. */
  private breath(
    out: AudioNode,
    time: number,
    frequency: number,
    volume: number,
    duration: number,
  ) {
    this.hiss(out, time, duration, Math.min(frequency, 9000), volume, 'bandpass', 2, 0.02);
  }

  private wobble(
    oscillator: OscillatorNode,
    time: number,
    duration: number,
    depth: number,
    rate: number,
  ) {
    const lfo = this.context.createOscillator();
    const amount = this.context.createGain();
    lfo.frequency.value = rate;
    amount.gain.setValueAtTime(0, time);
    amount.gain.linearRampToValueAtTime(depth, time + 0.25);
    lfo.connect(amount).connect(oscillator.frequency);
    lfo.start(time);
    lfo.stop(time + duration + 0.05);
    this.release(lfo, [amount]);
  }

  /** A plucked string (Karplus–Strong), rendered once per pitch and cached. */
  private string(
    out: AudioNode,
    time: number,
    midi: number,
    volume: number,
    length: number,
    damping: number,
  ) {
    const key = `${midi}:${length}:${damping}`;
    let buffer = this.plucks.get(key);
    if (!buffer) {
      buffer = this.renderString(midiToHz(midi), length, damping);
      if (this.plucks.size > 96) this.plucks.delete(this.plucks.keys().next().value as string);
      this.plucks.set(key, buffer);
    }
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const gain = this.context.createGain();
    gain.gain.value = volume;
    source.connect(gain).connect(out);
    this.release(source, [gain]);
    source.start(time);
  }

  private renderString(frequency: number, length: number, damping: number): AudioBuffer {
    const rate = this.context.sampleRate;
    const size = Math.floor(rate * length);
    const buffer = this.context.createBuffer(1, size, rate);
    const data = buffer.getChannelData(0);
    const period = Math.max(2, Math.round(rate / frequency));
    // Lower notes ring longer; `damping` shortens everything (pizzicato is heavily damped).
    const decay = Math.pow(0.001, 1 / (length * frequency)) * (1 - damping * 0.004);
    const ring = new Float32Array(period);
    // A softened noise burst gives a warmer attack than raw white noise.
    let last = 0;
    for (let i = 0; i < period; i++) {
      last = last * 0.4 + (Math.random() * 2 - 1) * 0.6;
      ring[i] = last;
    }
    let index = 0;
    for (let i = 0; i < size; i++) {
      const next = (index + 1) % period;
      const value = ring[index];
      data[i] = value;
      ring[index] = (value + ring[next]) * 0.5 * decay;
      index = next;
    }
    // Fade the very end so a long buffer never clicks.
    const fade = Math.min(size, Math.floor(rate * 0.03));
    for (let i = 0; i < fade; i++) data[size - 1 - i] *= i / fade;
    return buffer;
  }

  /** One shared panner per output and position, so panned notes cost no extra nodes. */
  private panned(out: AudioNode, pan: Pan): AudioNode {
    if (!pan || typeof this.context.createStereoPanner !== 'function') return out;
    const position = Math.round(Math.max(-1, Math.min(1, pan)) * 10) / 10;
    let byPan = this.panners.get(out);
    if (!byPan) {
      byPan = new Map();
      this.panners.set(out, byPan);
    }
    let panner = byPan.get(position);
    if (!panner) {
      panner = this.context.createStereoPanner();
      panner.pan.value = position;
      panner.connect(out);
      byPan.set(position, panner);
    }
    return panner;
  }

  private release(source: AudioScheduledSourceNode, nodes: readonly AudioNode[]) {
    source.onended = () => {
      source.disconnect();
      for (const node of nodes) node.disconnect();
    };
  }
}
