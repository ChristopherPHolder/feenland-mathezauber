import type { Buses } from '../../core/audio/mixer';
import { bassRoot, voicing } from '../../core/audio/notes';
import type { Recorded } from '../../core/audio/recorded';
import type { Drum, Instrument } from '../../core/audio/synth';
import { SONG_BARS, STEPS, type DrumSong } from './drum-songs';

interface Seat {
  readonly volume: number;
  readonly pan: number;
  /** How much of the hall is around the player. */
  readonly space?: number;
  /** Takes the edge off, in Hz. */
  readonly mellow?: number;
}

/** Who plays, how loud and where they stand on the log. */
const SEATS = {
  bassdrum: { volume: 1.6, pan: 0 },
  cajonlow: { volume: 2, pan: 0 },
  cajonhigh: { volume: 1.4, pan: 0.08, mellow: 5000 },
  eggshaker: { volume: 0.62, pan: 0.3, mellow: 6000 },
  bass: { volume: 1.05, pan: -0.05 },
  flute: { volume: 0.95, pan: -0.2, space: 0.35, mellow: 3600 },
  vibes: { volume: 0.62, pan: 0.35, space: 0.3 },
  choir: { volume: 0.42, pan: 0, space: 0.5, mellow: 2400 },
  strings: { volume: 0.5, pan: 0, space: 0.5, mellow: 2000 },
  pizzicato: { volume: 0.65, pan: -0.45, space: 0.2 },
  softtriangle: { volume: 0.6, pan: 0.5, space: 0.2 },
  logdrum: { volume: 0.8, pan: 0.5, space: 0.2 },
  maracas: { volume: 0.42, pan: -0.4 },
  handchimes: { volume: 0.45, pan: -0.5, space: 0.4 },
  ocarina: { volume: 0.75, pan: 0.45, space: 0.5, mellow: 1800 },
  jingles: { volume: 0.4, pan: -0.55, space: 0.2, mellow: 5000 },
  accordion: { volume: 0.4, pan: 0.55, space: 0.3, mellow: 1800 },
} as const satisfies Partial<Record<Recorded, Seat>>;

type Player = keyof typeof SEATS;

/** What the drums need for the music. */
export const BAND_PLAYERS = Object.keys(SEATS) as readonly Player[];

const HAND: Readonly<Record<string, number>> = { X: 1, x: 0.8, o: 0.5 };
const HIGH = '..x...x.';
const SHAKER = 'XoxoXoxo';

/** One eighth note of a song: where it is, and who has joined so far. */
export interface DrumStep {
  readonly song: DrumSong;
  /** Bars played since the song started. */
  readonly bar: number;
  readonly step: number;
  /** When it sounds, on the audio clock, and how long an eighth note is. */
  readonly time: number;
  readonly eighth: number;
  readonly layers: number;
  readonly extras: number;
}

/**
 * The band on the log. The core joins layer by layer as the streak grows (drums, bass, the mouse's
 * flute, the moths' bells, the frog choir); the extras joined for good with finished levels. Until
 * the recordings are loaded the synthesised instruments play the same notes.
 */
export class DrumPlayers {
  private readonly seats = new Map<Player, AudioNode>();
  private readonly nodes: AudioNode[] = [];

  /** `out` is the band's own fader, so all of it can be faded out at once. */
  constructor(
    private readonly buses: Buses,
    private readonly out: AudioNode,
    private readonly room?: AudioNode,
  ) {}

  play({ song, bar, step, time, eighth, layers, extras }: DrumStep) {
    const inSong = bar % SONG_BARS;
    const chord = song.chords[inSong];
    const next = song.chords[(inSong + 1) % SONG_BARS];

    const low = HAND[song.low[step]];
    if (low) {
      this.hit('cajonlow', 'kick', time, low * (step ? 0.85 : 1));
      if (step === 0) this.hit('bassdrum', 'kick', time, 0.7);
    }
    if (HAND[HIGH[step]]) this.hit('cajonhigh', 'brush', time, 0.8);
    // The end of the song gets a little fill, so the first beat feels like coming home.
    if (inSong === SONG_BARS - 1 && step >= 5)
      this.hit('cajonhigh', 'brush', time, 0.4 + (step - 5) * 0.15);
    this.hit('eggshaker', 'shaker', time, HAND[SHAKER[step]]);

    if (layers >= 2) {
      const root = bassRoot(chord, 31);
      const fifth = root + chord.intervals[2];
      const bass = step === 0 ? root : step === 3 ? root : step === 4 ? fifth : undefined;
      if (bass !== undefined)
        this.note('bass', 'pluckbass', time, bass, eighth * (step === 0 ? 2.8 : 1.8), 0.85);
      // A step towards the next chord.
      if (step === 7 && next.root !== chord.root) {
        const target = bassRoot(next, 31);
        this.note('bass', 'pluckbass', time, target + (target > root ? -2 : 2), eighth, 0.6);
      }
    }

    // Every third time round the bells take the tune and the flute holds long notes above them.
    const swapped = layers >= 4 && Math.floor(bar / SONG_BARS) % 3 === 2;
    const tune = song.tune.get(inSong * STEPS + step);
    const tones = voicing(chord, song.root + 9);
    if (layers >= 3) {
      if (swapped) {
        if (step === 0) this.note('flute', 'flute', time, tones[1], eighth * 7.5, 0.6);
      } else if (tune) {
        this.note('flute', 'flute', time, tune.midi, tune.steps * eighth * 0.95, 0.8);
      }
    }
    if (layers >= 4) {
      if (swapped) {
        if (tune) this.note('vibes', 'marimba', time, tune.midi, tune.steps * eighth, 0.95);
      } else if (step % 2) {
        const order = [0, 1, 2, 1];
        const tone = tones[order[(step - 1) / 2] % tones.length];
        this.note('vibes', 'marimba', time, tone, eighth * 2, 0.6);
      }
    }
    if (layers >= 5 && step === 0)
      for (const tone of voicing(chord, song.root)) this.hold('choir', time, tone, eighth * STEPS);

    if (extras > 0) this.extras(tones, inSong, step, time, eighth, extras);
  }

  /** The long chord while the beat waits for the right answer. */
  wait(song: DrumSong, bar: number, time: number, seconds: number) {
    const chord = song.chords[bar % SONG_BARS];
    for (const tone of voicing(chord, song.root)) {
      this.hold('strings', time, tone, seconds);
      this.hold('choir', time, tone, seconds);
    }
  }

  dispose() {
    for (const node of this.nodes) node.disconnect();
  }

  /**
   * The extras stay in the gaps the core band leaves: the cricket plucks its fiddle off the beat,
   * the snail's triangle opens every other bar, the woodpecker drums into the next pair of bars,
   * the squirrel shakes its maracas, the fireflies chime when a half of the song begins, the
   * owl hoots it home, the hare taps its tambourine on two and four, and the mole breathes a soft
   * chord on its accordion in every other bar.
   */
  private extras(
    tones: readonly number[],
    bar: number,
    step: number,
    time: number,
    eighth: number,
    joined: number,
  ) {
    if (joined >= 1 && (step === 3 || step === 7))
      for (const tone of tones.slice(1)) this.note('pizzicato', 'pizz', time, tone, eighth, 0.6);
    if (joined >= 2 && step === 0 && bar % 2 === 0) this.hit('softtriangle', 'triangle', time, 0.7);
    if (joined >= 3 && step === 7 && bar % 2 === 1)
      for (let k = 0; k < 4; k++)
        this.hit('logdrum', 'woodblock', time + (k * eighth) / 4, 0.45 + k * 0.1);
    if (joined >= 4 && step % 2) this.hit('maracas', 'shaker', time, step === 7 ? 0.8 : 0.5);
    if (joined >= 5 && bar % 4 === 0 && step === 0)
      [...tones, tones[0] + 12].forEach((tone, index) =>
        this.note('handchimes', 'celesta', time + index * 0.09, tone + 12, eighth, 0.6),
      );
    if (joined >= 6 && bar % 4 === 3 && (step === 4 || step === 6))
      this.note('ocarina', 'flute', time, tones[step === 4 ? 2 : 1], eighth * 1.7, 0.6);
    if (joined >= 7 && (step === 2 || step === 6)) this.hit('jingles', 'tambourine', time, 0.55);
    if (joined >= 8 && bar % 2 === 1 && (step === 0 || step === 4))
      for (const tone of tones.slice(0, 2))
        this.note('accordion', 'accordion', time, tone, eighth * 3.2, 0.5);
  }

  private note(
    player: Player,
    standIn: Instrument,
    time: number,
    midi: number,
    seconds: number,
    velocity: number,
  ) {
    const { synth } = this.buses;
    const seat = this.seat(player);
    const alive = velocity * (0.94 + Math.random() * 0.12);
    if (!synth.recorded.note(player, seat, time, midi, seconds, alive))
      synth.note(standIn, seat, time, midi, seconds, alive * 0.7);
  }

  private hold(player: 'choir' | 'strings', time: number, midi: number, seconds: number) {
    const { synth } = this.buses;
    const seat = this.seat(player);
    if (!synth.recorded.note(player, seat, time, midi, seconds, 0.6, { attack: 0.35 }))
      synth.note('pad', seat, time, midi, seconds, 0.6);
  }

  private hit(player: Player, standIn: Drum, time: number, velocity: number) {
    const { synth } = this.buses;
    const seat = this.seat(player);
    const alive = velocity * (0.94 + Math.random() * 0.12);
    if (!synth.recorded.hit(player, seat, time, alive)) synth.drum(standIn, seat, time, alive);
  }

  private seat(player: Player): AudioNode {
    const known = this.seats.get(player);
    if (known) return known;
    const { context } = this.buses;
    const { volume, pan, space, mellow }: Seat = SEATS[player];
    const input = context.createGain();
    input.gain.value = volume;
    this.nodes.push(input);
    let last: AudioNode = input;
    if (mellow) {
      const curtain = context.createBiquadFilter();
      curtain.type = 'lowpass';
      curtain.Q.value = 0.4;
      curtain.frequency.value = mellow;
      last = last.connect(curtain);
      this.nodes.push(curtain);
    }
    if (pan && typeof context.createStereoPanner === 'function') {
      const panner = context.createStereoPanner();
      panner.pan.value = pan;
      last = last.connect(panner);
      this.nodes.push(panner);
    }
    last.connect(this.out);
    if (space && this.room) {
      const send = context.createGain();
      send.gain.value = space;
      last.connect(send).connect(this.room);
      this.nodes.push(send);
    }
    this.seats.set(player, input);
    return input;
  }
}
