import type { Buses } from './audio-engine';
import { midiToHz } from './notes';

/**
 * The moments every game shares: the winner's fanfare, the sad trombone, time running out,
 * a streak, a countdown. Each takes the game's tonic so the fanfare is in the key of the music
 * that was just playing, and returns how long it lasts in seconds.
 */

const MAJOR = [0, 2, 4, 5, 7, 9, 11];

/** Winner's fanfare. More stars, more fanfare: 0 is a "ta-da", 3 adds bells and a crowd. */
export function fanfare(buses: Buses, at: number, tonic: number, stars: number): number {
  const { synth, effects: out } = buses;
  const r = tonic; // C4-ish
  if (stars <= 0) {
    synth.note('brass', out, at, r - 5, 0.12, 0.9);
    synth.note('brass', out, at + 0.14, r, 0.5, 1.1);
    synth.note('brass', out, at + 0.14, r + 4, 0.5, 0.8);
    synth.note('glock', out, at + 0.14, r + 24, 0.3, 0.8);
    synth.drum('kick', out, at + 0.14, 0.8);
    synth.drum('crash', out, at + 0.14, 0.5);
    return 1.2;
  }
  // A snare roll that swells into the first chord.
  const roll = stars >= 2 ? 0.55 : 0.3;
  for (let t = 0; t < roll; t += 0.035) {
    synth.drum('snare', out, at + t, 0.15 + (t / roll) * 0.5);
  }
  synth.drum('timpani', out, at, 0.5);
  const hit = at + roll + 0.33;
  // Pick-up triplet, then the tune: ta-ta-ta TAAA, ta-ta TAAA-AA.
  [0, 0.11, 0.22].forEach((offset) =>
    synth.note('brass', out, at + roll + offset, r - 5, 0.09, 0.9),
  );
  const tune: [number, number, number][] = [
    [0, r, 0.36],
    [0.42, r - 5, 0.1],
    [0.54, r, 0.1],
    [0.66, r + 4, 0.36],
    [1.08, r + 2, 0.1],
    [1.2, r + 4, 0.1],
    [1.32, r + 7, stars >= 2 ? 1.3 : 0.8],
  ];
  for (const [offset, pitch, length] of tune) {
    synth.note('brass', out, hit + offset, pitch, length, 1.1);
    synth.note('brass', out, hit + offset, pitch + 12, length, 0.45, 0.2);
  }
  // Chords underneath: I … IV … I, with timpani and a cymbal on the big notes.
  const chords: [number, number[], number][] = [
    [0, [r - 12, r - 8, r - 5], 0.6],
    [0.66, [r - 7, r - 3, r], 0.6],
    [1.32, [r - 12, r - 8, r - 5, r], stars >= 2 ? 1.3 : 0.8],
  ];
  for (const [offset, notes, length] of chords) {
    for (const pitch of notes) synth.note('horn', out, hit + offset, pitch, length, 0.8);
    synth.note('bass', out, hit + offset, notes[0] - 12, length, 1);
    synth.drum('kick', out, hit + offset, 0.9);
  }
  synth.drum('crash', out, hit, 0.7);
  synth.drum('timpani', out, hit + 1.32, 0.9);
  synth.drum('crash', out, hit + 1.32, stars >= 2 ? 1 : 0.6);
  let end = hit + 1.32 + (stars >= 2 ? 1.6 : 1.1);
  if (stars >= 2) {
    // Sparkling bells running up over the held chord.
    [0, 4, 7, 12, 16, 19, 24].forEach((step, i) =>
      synth.note('glock', out, hit + 1.4 + i * 0.07, r + 12 + step, 0.3, 0.7, i % 2 ? 0.4 : -0.4),
    );
  }
  if (stars >= 3) {
    applause(buses, hit + 1.35, 2.6);
    cheer(buses, hit + 1.4);
    sparkle(buses, hit + 2.1, tonic, 10);
    end = hit + 1.35 + 2.8;
  }
  return end - at;
}

/** A crowd clapping: hundreds of tiny filtered noise claps that swell and die away. */
export function applause(buses: Buses, at: number, seconds: number, loudness = 1) {
  const { synth, effects: out } = buses;
  const claps = Math.floor(seconds * 110);
  for (let i = 0; i < claps; i++) {
    const t = Math.random() * seconds;
    const envelope = Math.min(1, t / 0.25) * Math.max(0, 1 - t / seconds) ** 0.7;
    synth.hiss(
      out,
      at + t,
      0.02 + Math.random() * 0.03,
      900 + Math.random() * 1800,
      1.1 * envelope * loudness * (0.5 + Math.random() * 0.6),
      'bandpass',
      1.2,
      0.001,
    );
  }
}

/** A little crowd of children shouting "yay!": vowel-shaped buzzes that rise and fall. */
export function cheer(buses: Buses, at: number, voices = 6) {
  const c = buses.context;
  for (let v = 0; v < voices; v++) {
    const start = at + Math.random() * 0.12;
    const base = 330 + Math.random() * 220;
    const length = 0.7 + Math.random() * 0.35;
    const source = c.createOscillator();
    source.type = 'sawtooth';
    source.frequency.setValueAtTime(base * 0.85, start);
    source.frequency.exponentialRampToValueAtTime(base * 1.25, start + 0.22);
    source.frequency.exponentialRampToValueAtTime(base * 0.9, start + length);
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.12, start + 0.06);
    gain.gain.setValueAtTime(0.12, start + length * 0.6);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    // "ye-AY": the second formant glides from the e of "ye" to the a of "ay".
    const formants = [
      [650, 750, 6],
      [1900, 1700, 9],
      [2700, 2600, 10],
    ].map(([from, to, q], i) => {
      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = q;
      filter.frequency.setValueAtTime(from, start);
      filter.frequency.linearRampToValueAtTime(to, start + 0.25);
      const level = c.createGain();
      level.gain.value = [1, 0.6, 0.3][i];
      source.connect(filter).connect(level).connect(gain);
      return [filter, level];
    });
    gain.connect(buses.effects);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      for (const nodes of formants) for (const node of nodes) node.disconnect();
    };
    source.start(start);
    source.stop(start + length + 0.05);
  }
}

/** Random twinkles high in the key: stars, magic, coins raining. */
export function sparkle(buses: Buses, at: number, tonic: number, count = 6) {
  for (let i = 0; i < count; i++) {
    const degree = MAJOR[Math.floor(Math.random() * MAJOR.length)];
    buses.synth.note(
      'celesta',
      buses.effects,
      at + i * 0.06 + Math.random() * 0.03,
      tonic + 24 + degree + (Math.random() < 0.4 ? 12 : 0),
      0.2,
      0.45,
      Math.random() * 1.4 - 0.7,
    );
  }
}

/** The sad trombone: wah, wah, wah, waaaah. Funny rather than sad, for losing a race or duel. */
export function sadTrombone(buses: Buses, at: number, tonic: number): number {
  const c = buses.context;
  const base = tonic - 10; // around D3 for a C tonic
  const notes: [number, number, number][] = [
    [0, base + 3, 0.42],
    [0.48, base + 2, 0.42],
    [0.96, base + 1, 0.42],
    [1.44, base, 1.5],
  ];
  for (const [offset, midi, length] of notes) {
    const start = at + offset;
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

/** "Aww, nearly": a gentle falling sigh for a round that ended without a win. */
export function nearly(buses: Buses, at: number, tonic: number): number {
  const { synth, effects: out } = buses;
  synth.note('flute', out, at, tonic + 7, 0.3, 0.9);
  synth.note('flute', out, at + 0.32, tonic + 5, 0.3, 0.8);
  synth.note('flute', out, at + 0.64, tonic + 4, 0.7, 0.8);
  synth.note('harp', out, at + 0.64, tonic - 12, 0.5, 0.6);
  synth.note('harp', out, at + 0.64, tonic - 5, 0.5, 0.5);
  synth.note('harp', out, at + 0.64, tonic, 0.5, 0.5);
  return 1.6;
}

/** Time's up: an alarm bell rattling, then a falling "uh-oh". */
export function timeUp(buses: Buses, at: number, tonic: number): number {
  const { synth, effects: out } = buses;
  for (let t = 0; t < 0.9; t += 0.06) {
    synth.partial(out, at + t, 2100, 0.14, 0.002, 0.08);
    synth.partial(out, at + t, 2100 * 2.4, 0.05, 0.002, 0.05);
  }
  synth.note('clarinet', out, at + 1, tonic + 4, 0.22, 0.9);
  synth.note('clarinet', out, at + 1.26, tonic, 0.5, 0.9);
  synth.drum('tock', out, at + 1.26, 0.6);
  return 1.9;
}

/** A combo / streak: a quick run up the scale, higher for longer streaks. */
export function streak(buses: Buses, at: number, tonic: number, size: number): number {
  const { synth, effects: out } = buses;
  const lift = Math.min(5, Math.max(0, size - 2));
  const run = [0, 2, 4, 7, 9, 12].map((step) => step + MAJOR[lift % MAJOR.length]);
  run.forEach((step, i) =>
    synth.note('glock', out, at + i * 0.05, tonic + 12 + step, 0.2, 0.7, i / 6 - 0.4),
  );
  synth.drum('tambourine', out, at, 0.8);
  synth.drum('tambourine', out, at + 0.15, 0.6);
  return 0.6;
}

/** "Three, two, one": a woodblock per count. `go` is the bright brass chord with a whistle. */
export function count(buses: Buses, at: number, tonic: number, go: boolean): number {
  const { synth, effects: out } = buses;
  if (!go) {
    synth.drum('woodblock', out, at, 1);
    synth.note('marimba', out, at, tonic + 7, 0.2, 0.8);
    return 0.3;
  }
  for (const step of [0, 4, 7, 12]) synth.note('brass', out, at, tonic + step, 0.35, 0.9);
  synth.drum('crash', out, at, 0.5);
  synth.drum('kick', out, at, 0.8);
  synth.slide(out, at, 0.35, 1800, 2600, 0.05, 'sine', 40);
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
  synth.note('glock', out, at, tonic + 12 + degree + lift, 0.15, 0.8, -0.15);
  synth.note('glock', out, at + 0.09, tonic + 19 + degree + lift, 0.3, 0.9, 0.15);
  synth.note('marimba', out, at + 0.09, tonic + degree + lift, 0.3, 0.6);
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
  synth.slide(out, at + 0.02, 0.45, 520, 140, 0.08, 'triangle');
  return 0.5;
}

/** A spell or a throw: a rising magical whoosh with a sprinkle of bells. */
export function magic(buses: Buses, at: number, tonic: number): number {
  buses.synth.whoosh(buses.effects, at, 0.4, 500, 4200, 0.12);
  sparkle(buses, at + 0.12, tonic, 4);
  return 0.5;
}
