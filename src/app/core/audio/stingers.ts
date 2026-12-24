import type { Buses } from './mixer';
import { midiToHz } from './notes';

/**
 * The moments every game shares: the winner's fanfare, the sad trombone, time running out,
 * a streak, a countdown. Each takes the game's tonic so the fanfare is in the key of the music
 * that was just playing, and returns how long it lasts in seconds.
 */

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
/** The pentatonic scale: any two of its notes sound well together. */
const SWEET = [0, 2, 4, 7, 9];

/** Winner's fanfare. More stars, more fanfare: 0 is a "ta-da", 3 brings a harp and a crowd. */
export function fanfare(buses: Buses, at: number, tonic: number, stars: number): number {
  const { synth, effects: out } = buses;
  // Trumpets sit best with the tune between C4 and C5.
  const r = tonic > 65 ? tonic - 12 : tonic;
  if (stars <= 0) {
    for (const step of [-5, 0, 4]) synth.note('horn', out, at, r + step, 0.14, 0.6);
    for (const step of [-12, 0, 4, 7]) synth.note('horn', out, at + 0.18, r + step, 0.7, 0.7);
    synth.note('brass', out, at + 0.18, r + 12, 0.7, 0.6);
    synth.note('marimba', out, at + 0.18, r + 12, 0.4, 0.6);
    synth.drum('timpani', out, at + 0.18, 0.6);
    return 1.3;
  }
  // A drum roll that swells into the first chord.
  const roll = stars >= 2 ? 0.5 : 0.26;
  for (let t = 0; t < roll; t += 0.055) {
    synth.drum('snare', out, at + t, 0.12 + (t / roll) * 0.3);
  }
  const hit = at + roll + 0.3;
  // Pick-up triplet, then the tune in three voices: ta-ta-ta TAAA, ta-ta TAAA-AA.
  [0, 0.1, 0.2].forEach((offset) => {
    synth.note('brass', out, at + roll + offset, r + 7, 0.09, 0.6);
    synth.note('horn', out, at + roll + offset, r - 5, 0.09, 0.6);
  });
  const last = stars >= 2 ? 1.5 : 0.9;
  const tune: [offset: number, top: number, second: number, length: number][] = [
    [0, 12, 7, 0.38],
    [0.42, 7, 4, 0.1],
    [0.54, 9, 5, 0.1],
    [0.66, 12, 9, 0.38],
    [1.08, 11, 7, 0.1],
    [1.2, 14, 11, 0.1],
    [1.32, 16, 12, last],
  ];
  for (const [offset, top, second, length] of tune) {
    synth.note('brass', out, hit + offset, r + top, length, 0.85, -0.15);
    synth.note('brass', out, hit + offset, r + second, length, 0.6, 0.2);
  }
  // Horns underneath: I … IV … V … I, with a kettledrum on the big notes.
  const chords: [offset: number, steps: number[], length: number][] = [
    [0, [-12, -5, 4], 0.6],
    [0.66, [-7, 0, 5], 0.4],
    [1.08, [-5, 2, 7], 0.22],
    [1.32, [-12, -5, 0, 4, 7], last],
  ];
  for (const [offset, steps, length] of chords) {
    for (const step of steps) synth.note('horn', out, hit + offset, r + step, length, 0.6);
  }
  synth.drum('timpani', out, hit, 0.7);
  synth.drum('timpani', out, hit + 1.32, 0.9);
  synth.drum('crash', out, hit + 1.32, stars >= 2 ? 0.6 : 0.4);
  let end = hit + 1.32 + last + 0.2;
  if (stars >= 2) {
    // A harp sweeps up over the held chord.
    [0, 4, 7, 12, 16, 19, 24, 28].forEach((step, i) =>
      synth.note('harp', out, hit + 1.45 + i * 0.06, r + step, 1, 0.55 + i * 0.03, i / 5 - 0.7),
    );
  }
  if (stars >= 3) {
    applause(buses, hit + 1.5, 2.6);
    sparkle(buses, hit + 2.1, tonic, 6);
    end = hit + 1.5 + 2.7;
  }
  return end - at;
}

/** A crowd clapping: real hands once they are loaded, else tiny filtered noise claps. */
export function applause(buses: Buses, at: number, seconds: number, loudness = 1) {
  const { synth, effects: out } = buses;
  const hands = synth.recorded.has('handclap');
  const claps = Math.floor(seconds * (hands ? 34 : 110));
  for (let i = 0; i < claps; i++) {
    const t = Math.random() * seconds;
    const envelope = Math.min(1, t / 0.25) * Math.max(0, 1 - t / seconds) ** 0.7;
    const strength = envelope * loudness * (0.5 + Math.random() * 0.6);
    // Big and small hands.
    if (hands) {
      const tune = Math.random() * 8 - 5;
      if (strength > 0.05) synth.recorded.hit('handclap', out, at + t, strength * 0.42, tune);
      continue;
    }
    synth.hiss(
      out,
      at + t,
      0.02 + Math.random() * 0.03,
      900 + Math.random() * 1200,
      strength,
      'bandpass',
      1.2,
      0.001,
    );
  }
}

/** Random soft twinkles in the key: stars, magic, coins raining. */
export function sparkle(buses: Buses, at: number, tonic: number, count = 6) {
  for (let i = 0; i < count; i++) {
    const degree = SWEET[Math.floor(Math.random() * SWEET.length)];
    buses.synth.note(
      'celesta',
      buses.effects,
      at + i * 0.06 + Math.random() * 0.03,
      tonic + 12 + degree + (Math.random() < 0.4 ? 12 : 0),
      0.2,
      0.38,
      Math.random() * 1.4 - 0.7,
    );
  }
}

/** The sad trombone: wah, wah, wah, waaaah. Funny rather than sad, for losing a race or duel. */
export function sadTrombone(buses: Buses, at: number, tonic: number): number {
  const c = buses.context;
  const base = tonic - 10; // around D3 for a C tonic
  const real = buses.synth.recorded.has('trombone');
  const notes: [number, number, number][] = [
    [0, base + 3, 0.42],
    [0.48, base + 2, 0.42],
    [0.96, base + 1, 0.42],
    [1.44, base, 1.5],
  ];
  for (const [offset, midi, length] of notes) {
    const start = at + offset;
    if (real) {
      wah(buses, start, midi, length);
      continue;
    }
    const f = midiToHz(midi);
    const oscillator = c.createOscillator();
    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(f * 1.02, start);
    oscillator.frequency.exponentialRampToValueAtTime(f * 0.985, start + length);
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 6;
    // The plunger mute: each note opens ("wa") and closes ("ah").
    filter.frequency.setValueAtTime(f * 1.5, start);
    filter.frequency.exponentialRampToValueAtTime(f * 6, start + 0.12);
    filter.frequency.exponentialRampToValueAtTime(f * 2, start + length);
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.22, start + 0.05);
    gain.gain.setValueAtTime(0.22, start + length * 0.8);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length + 0.1);
    const nodes: AudioNode[] = [filter, gain];
    if (length > 1) {
      // The last note wobbles.
      const lfo = c.createOscillator();
      const depth = c.createGain();
      lfo.frequency.value = 6.5;
      depth.gain.setValueAtTime(0, start);
      depth.gain.linearRampToValueAtTime(f * 0.04, start + 0.4);
      lfo.connect(depth).connect(oscillator.frequency);
      lfo.start(start);
      lfo.stop(start + length + 0.15);
      lfo.onended = () => {
        lfo.disconnect();
        depth.disconnect();
      };
    }
    oscillator.connect(filter).connect(gain).connect(buses.effects);
    oscillator.onended = () => {
      oscillator.disconnect();
      for (const node of nodes) node.disconnect();
    };
    oscillator.start(start);
    oscillator.stop(start + length + 0.15);
  }
  buses.synth.drum('lowtom', buses.effects, at + 1.44, 0.5);
  return 3.1;
}

/** One plunger-muted trombone note: the hand opens ("wa") and closes ("ah"). */
function wah({ context, synth, effects }: Buses, at: number, midi: number, length: number) {
  const mute = context.createBiquadFilter();
  mute.type = 'lowpass';
  mute.Q.value = 3;
  mute.frequency.setValueAtTime(420, at);
  mute.frequency.exponentialRampToValueAtTime(2200, at + 0.14);
  mute.frequency.exponentialRampToValueAtTime(600, at + length);
  mute.connect(effects);
  // The long last note sinks in small steps, each slurred into the next.
  const sighs = length > 1 ? [0, -0.25, -0.5, -0.8] : [0];
  sighs.forEach((sink, i) =>
    synth.recorded.note(
      'trombone',
      mute,
      at + (i * length) / sighs.length,
      midi + sink,
      length / sighs.length + 0.03,
      1.1 - i * 0.15,
      { legato: i > 0 },
    ),
  );
  setTimeout(() => mute.disconnect(), (at - context.currentTime + length + 1) * 1000);
}

/** "Aww, nearly": a gentle falling sigh for a round that ended without a win. */
export function nearly(buses: Buses, at: number, tonic: number): number {
  const { synth, effects: out } = buses;
  synth.note('clarinet', out, at, tonic + 7, 0.3, 0.7);
  synth.note('clarinet', out, at + 0.32, tonic + 5, 0.3, 0.6);
  synth.note('clarinet', out, at + 0.64, tonic + 4, 0.9, 0.65);
  [-12, -5, 0, 4].forEach((step, i) =>
    synth.note('harp', out, at + 0.64 + i * 0.05, tonic + step, 1, 0.55),
  );
  return 1.8;
}

/** Time's up: a kitchen-timer ring, then a falling "uh-oh". */
export function timeUp(buses: Buses, at: number, tonic: number): number {
  const { synth, effects: out } = buses;
  for (let i = 0; i < 8; i++) {
    synth.note('bell', out, at + i * 0.1, tonic + (i % 2 ? 16 : 12), 0.1, 0.55 - i * 0.02);
    synth.drum('woodblock', out, at + i * 0.1, 0.25);
  }
  synth.note('clarinet', out, at + 1, tonic + 4, 0.24, 0.7);
  synth.note('clarinet', out, at + 1.26, tonic, 0.5, 0.7);
  return 1.9;
}

/** A combo / streak: a quick run up the scale, higher for longer streaks. */
export function streak(buses: Buses, at: number, tonic: number, size: number): number {
  const { synth, effects: out } = buses;
  const lift = Math.min(5, Math.max(0, size - 2));
  const run = [0, 2, 4, 7, 9, 12].map((step) => step + MAJOR[lift % MAJOR.length]);
  run.forEach((step, i) =>
    synth.note('marimba', out, at + i * 0.055, tonic + step, 0.2, 0.6 + i * 0.05, i / 6 - 0.4),
  );
  synth.note('bell', out, at + 0.3, tonic + 12 + run[5] - 12, 0.4, 0.6);
  synth.drum('tambourine', out, at, 0.5);
  return 0.6;
}

/** "Three, two, one": a woodblock per count. `go` is a bright brass chord. */
export function count(buses: Buses, at: number, tonic: number, go: boolean): number {
  const { synth, effects: out } = buses;
  if (!go) {
    synth.drum('woodblock', out, at, 1);
    synth.note('marimba', out, at, tonic + 7, 0.2, 0.8);
    return 0.3;
  }
  const r = tonic > 65 ? tonic - 12 : tonic;
  for (const step of [0, 4, 7]) synth.note('horn', out, at, r + step, 0.4, 0.7);
  synth.note('brass', out, at, r + 12, 0.4, 0.8);
  synth.drum('crash', out, at, 0.35);
  synth.drum('kick', out, at, 0.8);
  return 0.6;
}

/** One tick of a timer that is running out; `urgent` makes it a higher, harder tick. */
export function tick(buses: Buses, at: number, urgent: boolean) {
  buses.synth.drum(urgent ? 'woodblock' : 'tock', buses.effects, at, urgent ? 0.9 : 0.6);
}

/** A right answer: a bright two-note chime that climbs the scale as the streak grows. */
export function chime(buses: Buses, at: number, tonic: number, streakSize = 0): number {
  const { synth, effects: out } = buses;
  const degree = MAJOR[Math.min(streakSize, 6)];
  const lift = streakSize >= 7 ? 12 : 0;
  synth.note('marimba', out, at, tonic + degree + lift, 0.15, 0.75, -0.15);
  synth.note('marimba', out, at + 0.09, tonic + 7 + degree + lift, 0.3, 0.8, 0.15);
  synth.note('bell', out, at + 0.09, tonic + 12 + degree + lift, 0.5, 0.5);
  if (streakSize >= 3) sparkle(buses, at + 0.15, tonic, Math.min(8, streakSize));
  return 0.5;
}

/** A wrong answer: a soft wooden bonk and a falling "uh-oh". Never harsh. */
export function oops(buses: Buses, at: number, tonic: number): number {
  const { synth, effects: out } = buses;
  synth.drum('tock', out, at, 0.7);
  synth.note('clarinet', out, at + 0.02, tonic + 3, 0.14, 0.75);
  synth.note('clarinet', out, at + 0.18, tonic - 2, 0.3, 0.7);
  return 0.5;
}

/** Being hit: a thump, a crunch and a falling swoop. */
export function hurt(buses: Buses, at: number): number {
  const { synth, effects: out } = buses;
  synth.drum('kick', out, at, 1);
  synth.drum('lowtom', out, at, 0.8);
  synth.hiss(out, at, 0.18, 900, 0.25, 'bandpass', 0.8);
  synth.slide(out, at + 0.02, 0.4, 330, 110, 0.08, 'triangle');
  return 0.5;
}

/** A spell or a throw: a rising breath of air with a sprinkle of bells. */
export function magic(buses: Buses, at: number, tonic: number): number {
  buses.synth.whoosh(buses.effects, at, 0.4, 300, 1800, 0.1);
  sparkle(buses, at + 0.12, tonic, 4);
  return 0.5;
}
