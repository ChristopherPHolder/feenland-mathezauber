import { Synth } from './synth';

/** Where sounds go. Offline renders (specs, sound checks) pass an OfflineAudioContext. */
export interface Buses {
  readonly context: BaseAudioContext;
  readonly synth: Synth;
  /** Background music: follows the music switch and ducks under fanfares. */
  readonly music: AudioNode;
  /** Sound effects and fanfares: follow the effects switch. */
  readonly effects: AudioNode;
  /** The music's own way into the hall, for instruments that sit further back. */
  readonly room?: AudioNode;
}

export interface Mixer {
  readonly buses: Buses;
  readonly musicLevel: GainNode;
  readonly effectsLevel: GainNode;
  /** The gains that go down while something more important plays. */
  readonly ducked: readonly GainNode[];
}

export const MUSIC_LEVEL = 0.55;
export const EFFECTS_LEVEL = 1;
const ROOM_LEVEL = 0.55;

/**
 * The mixing desk: a music and an effects bus that both send a little into the same small hall and
 * meet in a limiter, so a fanfare over the music never distorts.
 */
export function createMixer(context: BaseAudioContext): Mixer {
  const gain = (value = 1) => {
    const node = context.createGain();
    node.gain.value = value;
    return node;
  };
  const master = gain(0.9);
  if (typeof context.createDynamicsCompressor === 'function') {
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 8;
    limiter.ratio.value = 6;
    limiter.attack.value = 0.004;
    limiter.release.value = 0.2;
    master.connect(limiter).connect(context.destination);
  } else {
    master.connect(context.destination);
  }
  const music = gain();
  const musicLevel = gain(MUSIC_LEVEL);
  music.connect(musicLevel).connect(master);
  const effects = gain(EFFECTS_LEVEL);
  effects.connect(master);
  const hall = createHall(context, master);
  let room: GainNode | undefined;
  if (hall) {
    music.connect(gain(0.2)).connect(hall);
    effects.connect(gain(0.2)).connect(hall);
    room = gain();
    room.connect(hall);
  }
  return {
    buses: { context, synth: new Synth(context), music, effects, room },
    musicLevel,
    effectsLevel: effects,
    ducked: room ? [music, room] : [music],
  };
}

function createHall(context: BaseAudioContext, output: AudioNode): AudioNode | undefined {
  if (typeof context.createConvolver !== 'function') return undefined;
  try {
    const convolver = context.createConvolver();
    convolver.buffer = hallImpulse(context);
    const level = context.createGain();
    level.gain.value = ROOM_LEVEL;
    convolver.connect(level).connect(output);
    return convolver;
  } catch {
    return undefined;
  }
}

/**
 * The echo of a small wooden hall: a few early reflections from the walls, then a tail that gets
 * darker as it fades, because air and curtains swallow the high notes first. Left and right differ,
 * which is what makes it feel wide.
 */
function hallImpulse(context: BaseAudioContext, seconds = 2.2): AudioBuffer {
  const rate = context.sampleRate;
  const length = Math.floor(rate * seconds);
  const impulse = context.createBuffer(2, length, rate);
  const walls = [
    [0.013, 0.021, 0.034, 0.047],
    [0.017, 0.026, 0.031, 0.053],
  ];
  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    const start = Math.floor(rate * 0.02);
    let smooth = 0;
    for (let i = start; i < length; i++) {
      const t = (i - start) / rate;
      // Follows the noise quickly at first (bright) and slowly later (dark).
      const open = 0.5 * Math.exp(-t * 2.4) + 0.06;
      smooth += (Math.random() * 2 - 1 - smooth) * open;
      const rise = Math.min(1, t / 0.03);
      data[i] = (smooth / Math.sqrt(open)) * rise * 10 ** ((-3 * t) / seconds);
    }
    walls[channel].forEach((time, i) => {
      const at = Math.floor(time * rate);
      if (at < length) data[at] += 1.1 * 0.75 ** i * (i % 2 ? -1 : 1);
    });
  }
  return impulse;
}
