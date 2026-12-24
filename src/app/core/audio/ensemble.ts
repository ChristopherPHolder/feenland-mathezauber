import type { Buses } from './mixer';
import { chordNotes, voicing, type Chord } from './notes';
import type { CompiledScore, CompiledSection, DrumPart, Part } from './score';

const LOOKAHEAD = 0.15;
const TICK_MS = 25;
/** Seconds a player may be early or late. Drums keep time for the others. */
const LOOSE = 0.007;
const TIGHT = 0.0025;

const STRENGTH: Readonly<Record<string, number>> = { X: 1.18, x: 1, o: 0.62, g: 0.38 };

/**
 * Plays a score with recorded instruments on the music bus, looping, with a look-ahead scheduler
 * on the audio clock so the beat stays steady even when the page is busy drawing 3D. The players
 * breathe: beats are stronger than off-beats, high notes a little louder, nobody exactly on time.
 */
export class Ensemble {
  private readonly output: GainNode;
  private readonly wet?: GainNode;
  private readonly seats = new Map<string, AudioNode>();
  private readonly nodes: AudioNode[] = [];
  private readonly order: readonly CompiledSection[];
  private readonly introSteps: number;
  private readonly loopSteps: number;
  private timer?: ReturnType<typeof setInterval>;
  private step = 0;
  private nextTime = 0;
  private level = 1;
  private tempo = 1;
  private stopped = false;

  constructor(
    private readonly buses: Buses,
    private readonly compiled: CompiledScore,
  ) {
    const { score, sections } = compiled;
    const { context } = buses;
    this.output = context.createGain();
    this.output.gain.value = 0;
    this.output.connect(buses.music);
    if (buses.room) {
      this.wet = context.createGain();
      this.wet.gain.value = 0;
      this.wet.connect(buses.room);
    }
    for (const [key, part] of [
      ...Object.entries(score.parts),
      ...Object.entries(score.drums ?? {}).map(([name, drum]) => [`drum ${name}`, drum] as const),
    ]) {
      this.seats.set(key, this.seat(part));
    }
    const steps = (names: readonly string[]) =>
      names.reduce((sum, name) => sum + sections.get(name)!.bars * score.stepsPerBar, 0);
    this.introSteps = steps(score.intro ?? []);
    this.loopSteps = steps(score.form);
    this.order = [...(score.intro ?? []), ...score.form].map((name) => sections.get(name)!);
  }

  /** Starts (or restarts) from the top, fading in over `fade` seconds. */
  start(fade = 0.4, intensity = this.level) {
    this.stopped = false;
    this.level = intensity;
    this.fade(this.compiled.score.volume ?? 1, fade);
    this.nextTime = this.buses.context.currentTime + 0.08;
    if (this.timer === undefined) {
      this.timer = setInterval(() => this.pump(), TICK_MS);
      this.pump();
    }
  }

  /** Fades out, then frees every node. It cannot be started again afterwards. */
  stop(fade = 0.5) {
    if (this.stopped) return;
    this.stopped = true;
    this.halt();
    this.fade(0, Math.max(0.02, fade));
    setTimeout(
      () => {
        for (const node of [...this.nodes, this.output, this.wet]) node?.disconnect();
      },
      (fade + 5) * 1000,
    );
  }

  /** Holds the music where it is (pause menus); `resume` carries on from the same bar. */
  hold() {
    this.halt();
    this.fade(0, 0.15);
  }

  resume() {
    if (this.stopped || this.timer !== undefined) return;
    this.start(0.3);
  }

  setIntensity(level: number) {
    this.level = Math.max(0, Math.min(2, Math.round(level)));
  }

  /** Speeds the music up (1 = as written), for the last seconds of a timer. */
  setTempo(factor: number) {
    this.tempo = Math.max(0.5, Math.min(1.6, factor));
  }

  /** Sets up an offline render: full volume from `time`, no timer. */
  cue(time: number, intensity: number) {
    this.level = intensity;
    this.output.gain.value = this.compiled.score.volume ?? 1;
    if (this.wet) this.wet.gain.value = this.compiled.score.volume ?? 1;
    this.nextTime = time;
  }

  /** Schedules every step that starts before `time`. Offline renders call this directly. */
  scheduleUntil(time: number) {
    while (this.nextTime < time) {
      this.play(this.step, this.nextTime);
      this.nextTime += this.stepSeconds;
      this.step++;
    }
  }

  private get stepSeconds() {
    const { bpm, stepsPerBeat } = this.compiled.score;
    return 60 / (bpm * this.tempo) / stepsPerBeat;
  }

  private halt() {
    if (this.timer !== undefined) clearInterval(this.timer);
    this.timer = undefined;
  }

  private fade(to: number, seconds: number) {
    const now = this.buses.context.currentTime;
    for (const node of [this.output, this.wet]) {
      if (!node) continue;
      node.gain.cancelScheduledValues(now);
      node.gain.setValueAtTime(node.gain.value, now);
      node.gain.linearRampToValueAtTime(to, now + seconds);
    }
  }

  private pump() {
    const { context } = this.buses;
    if (context.state !== 'running') return;
    // After a long stall (a suspended tab), jump back to now instead of rushing the backlog.
    if (this.nextTime < context.currentTime - 0.2) this.nextTime = context.currentTime + 0.05;
    this.scheduleUntil(context.currentTime + LOOKAHEAD);
  }

  /** A player's place on the stage: loudness, left or right, and how much room is around it. */
  private seat(player: Part | DrumPart): AudioNode {
    const { volume = 1, pan = 0, space = 0 } = player;
    const { context } = this.buses;
    const input = context.createGain();
    input.gain.value = volume;
    let last: AudioNode = input;
    if ('mellow' in player && player.mellow) {
      const curtain = context.createBiquadFilter();
      curtain.type = 'lowpass';
      curtain.Q.value = 0.4;
      curtain.frequency.value = player.mellow;
      last = input.connect(curtain);
      this.nodes.push(curtain);
    }
    if (pan && typeof context.createStereoPanner === 'function') {
      const panner = context.createStereoPanner();
      panner.pan.value = pan;
      last = last.connect(panner);
      this.nodes.push(panner);
    }
    last.connect(this.output);
    if (space && this.wet) {
      const send = context.createGain();
      send.gain.value = space;
      last.connect(send).connect(this.wet);
      this.nodes.push(send);
    }
    this.nodes.push(input);
    return input;
  }

  private sectionAt(step: number) {
    const per = this.compiled.score.stepsPerBar;
    let within =
      step < this.introSteps ? step : this.introSteps + ((step - this.introSteps) % this.loopSteps);
    let index = 0;
    while (within >= this.order[index].bars * per) within -= this.order[index++].bars * per;
    const next = this.order[index + 1] ?? this.order[this.compiled.score.intro?.length ?? 0];
    return { section: this.order[index], within, next };
  }

  private play(globalStep: number, time: number) {
    const { score } = this.compiled;
    const { section, within, next } = this.sectionAt(globalStep);
    const per = score.stepsPerBar;
    const inBar = within % per;
    const bar = Math.floor(within / per);
    const dur = this.stepSeconds;
    const swing = score.swing && inBar % 2 === 1 ? score.swing * dur : 0;
    const at = time + swing;
    const weight =
      (inBar === 0 ? 1 : inBar % score.stepsPerBeat === 0 ? 0.92 : 0.8) * section.dynamics;
    const chord = section.chordAt[within];

    for (const [key, part] of Object.entries(score.parts)) {
      if (this.level < (part.from ?? 0) || this.level > (part.until ?? 2)) continue;
      const line = section.lines.get(key);
      if (line) {
        const note = line.get(within);
        if (!note) continue;
        // High notes lift, and an accent is an accent.
        const [low, high] = section.spans.get(key)!;
        const top = Math.max(...note.pitches);
        const shape = 0.88 + (high > low ? (0.2 * (top - low)) / (high - low) : 0.1);
        const strength = Math.max(weight, 0.86 * section.dynamics) * shape;
        const slurred = !!part.legato && note.joined && !note.accent;
        note.pitches.forEach((pitch, i) =>
          this.note(
            key,
            part,
            at + this.loose(LOOSE) + i * (part.strum ?? 0),
            pitch,
            note.steps * dur * (part.legato ? 1.02 : 0.92),
            strength * (note.accent ? 1.15 : 1),
            slurred,
          ),
        );
        continue;
      }
      if (part.as === 'pad') {
        const steps = section.patterns.has(key) ? section.chordStarts.get(within) : undefined;
        if (!steps) continue;
        for (const pitch of tones(chord, part.at ?? 60)) {
          this.note(key, part, time, pitch, steps * dur, section.dynamics, false);
        }
        continue;
      }
      const bars = section.patterns.get(key);
      const pattern = bars?.[bar % bars.length];
      const char = pattern?.[inBar];
      if (!pattern || !char || char === '.' || char === '-') continue;
      let steps = 1;
      while (pattern[inBar + steps] === '-') steps++;
      const length = steps * dur * 0.96;
      const start = at + this.loose(LOOSE);
      if (part.as === 'chords') {
        const notes = tones(chord, part.at ?? 60);
        // The hand comes back up on the off-beats.
        if (inBar % score.stepsPerBeat) notes.reverse();
        notes.forEach((pitch, i) =>
          this.note(
            key,
            part,
            start + i * (part.strum ?? 0),
            pitch,
            length,
            weight * (STRENGTH[char] ?? 1),
            false,
          ),
        );
      } else if (part.as === 'arp') {
        const notes = tones(chord, part.at ?? 60);
        const index = Number(char);
        const pitch = notes[index % notes.length] + 12 * Math.floor(index / notes.length);
        this.note(key, part, start, pitch, length, weight, false);
      } else {
        const after = section.chordAt[within + steps] ?? next.chordAt[0];
        this.note(
          key,
          part,
          start,
          bassNote(char, chord, after, part.at ?? 36),
          length,
          weight,
          false,
        );
      }
    }

    for (const [key, drum] of Object.entries(score.drums ?? {})) {
      if (this.level < (drum.from ?? 1)) continue;
      const bars = section.hits.get(key);
      const char = bars?.[bar % bars.length][inBar];
      if (!char || char === '.') continue;
      const velocity = (STRENGTH[char] ?? 1) * weight * (0.94 + Math.random() * 0.12);
      this.buses.synth.recorded.hit(
        drum.drum,
        this.seats.get(`drum ${key}`)!,
        at + this.loose(TIGHT),
        velocity,
        drum.tune ?? 0,
      );
    }
  }

  private note(
    key: string,
    part: Part,
    at: number,
    pitch: number,
    length: number,
    velocity: number,
    legato: boolean,
  ) {
    this.buses.synth.recorded.note(
      part.instrument,
      this.seats.get(key)!,
      at,
      pitch,
      length,
      velocity * (0.95 + Math.random() * 0.1),
      { legato, attack: part.attack },
    );
  }

  private loose(seconds: number) {
    return (Math.random() + Math.random() - 1) * seconds;
  }
}

/** Up to four notes around `centre`; the bass already has the root of a richer chord. */
export function tones(chord: Chord, centre: number): number[] {
  const intervals = chord.intervals.length > 4 ? chord.intervals.slice(1) : chord.intervals;
  return voicing({ root: chord.root, intervals }, centre);
}

/** What the bass plays for a pattern character. */
export function bassNote(char: string, chord: Chord, next: Chord, low: number): number {
  const place = (pitchClass: number) => low + ((pitchClass - low + 120) % 12);
  const root = place(chord.bass ?? chord.root);
  const [, third, fifth, seventh] = chordNotes(chord, place(chord.root));
  switch (char) {
    case '3':
      return third;
    case '5':
      return fifth;
    case '7':
      return seventh ?? place(chord.root) + 12;
    case 'O':
      return root + 12;
    case 'a': {
      // A semitone away from where the next chord starts, from whichever side is nearer.
      const target = place(next.bass ?? next.root);
      return target > root ? target - 1 : target + 1;
    }
    default:
      return root;
  }
}
