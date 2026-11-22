import type { Buses } from './audio-engine';
import { bassRoot, chordNotes, voicing } from './notes';
import type { Drum } from './synth';
import type { CompiledTheme, PatternVoice } from './theme';

const LOOKAHEAD = 0.15;
const TICK_MS = 25;

/**
 * Plays a compiled theme on the music bus, looping, with a look-ahead scheduler on the audio
 * clock so the beat stays steady even when the page is busy drawing 3D.
 */
export class Band {
  private readonly output: GainNode;
  private timer?: ReturnType<typeof setInterval>;
  private step = 0;
  private nextTime = 0;
  private intensityLevel = 1;
  private tempo = 1;
  private stopped = false;

  constructor(
    private readonly buses: Buses,
    private readonly compiled: CompiledTheme,
  ) {
    this.output = buses.context.createGain();
    this.output.gain.value = 0;
    this.output.connect(buses.music);
  }

  get intensity() {
    return this.intensityLevel;
  }

  /** Starts (or restarts) from the top, fading in over `fade` seconds. */
  start(fade = 0.4, intensity = this.intensityLevel) {
    this.stopped = false;
    this.intensityLevel = intensity;
    const now = this.buses.context.currentTime;
    this.output.gain.cancelScheduledValues(now);
    this.output.gain.setValueAtTime(this.output.gain.value, now);
    this.output.gain.linearRampToValueAtTime(this.compiled.theme.volume ?? 1, now + fade);
    this.nextTime = now + 0.08;
    if (this.timer === undefined) {
      this.timer = setInterval(() => this.pump(), TICK_MS);
      this.pump();
    }
  }

  /** Fades out, then frees every node. The band cannot be started again afterwards. */
  stop(fade = 0.5) {
    if (this.stopped) return;
    this.stopped = true;
    if (this.timer !== undefined) clearInterval(this.timer);
    this.timer = undefined;
    const now = this.buses.context.currentTime;
    this.output.gain.cancelScheduledValues(now);
    this.output.gain.setValueAtTime(this.output.gain.value, now);
    this.output.gain.linearRampToValueAtTime(0, now + Math.max(0.02, fade));
    setTimeout(() => this.output.disconnect(), (fade + 4) * 1000);
  }

  /** Holds the band where it is (pause menus); `resume` carries on from the same bar. */
  hold() {
    if (this.timer !== undefined) clearInterval(this.timer);
    this.timer = undefined;
    const now = this.buses.context.currentTime;
    this.output.gain.cancelScheduledValues(now);
    this.output.gain.setValueAtTime(this.output.gain.value, now);
    this.output.gain.linearRampToValueAtTime(0, now + 0.15);
  }

  resume() {
    if (this.stopped || this.timer !== undefined) return;
    this.start(0.3);
  }

  setIntensity(level: number) {
    this.intensityLevel = Math.max(0, Math.min(2, Math.round(level)));
  }

  /** Speeds the band up (1 = written tempo), for the last seconds of a timer. */
  setTempo(factor: number) {
    this.tempo = Math.max(0.5, Math.min(1.6, factor));
  }

  private get stepSeconds() {
    const { bpm, stepsPerBeat } = this.compiled.theme;
    return 60 / (bpm * this.tempo) / stepsPerBeat;
  }

  private pump() {
    const context = this.buses.context;
    if (context.state !== 'running') return;
    // After a long stall (a suspended tab), jump back to now instead of rushing the backlog.
    if (this.nextTime < context.currentTime - 0.2) this.nextTime = context.currentTime + 0.05;
    this.scheduleUntil(context.currentTime + LOOKAHEAD);
  }

  /** Schedules every step that starts before `time`. Offline renders call this directly. */
  scheduleUntil(time: number) {
    while (this.nextTime < time) {
      this.play(this.step, this.nextTime);
      this.nextTime += this.stepSeconds;
      this.step++;
    }
  }

  /** Sets up an offline render: full volume from `time`, no timer. */
  cue(time: number, intensity: number) {
    this.intensityLevel = intensity;
    this.output.gain.value = this.compiled.theme.volume ?? 1;
    this.nextTime = time;
  }

  private play(globalStep: number, time: number) {
    const { theme, sections } = this.compiled;
    const per = theme.stepsPerBar;
    const lengths = theme.form.map((index) => sections[index].bars * per);
    const loop = lengths.reduce((a, b) => a + b, 0);
    const pass = Math.floor(globalStep / loop);
    let within = globalStep % loop;
    let formIndex = 0;
    while (within >= lengths[formIndex]) within -= lengths[formIndex++];
    const section = sections[theme.form[formIndex]];
    const stepInBar = within % per;
    const lastBar = within >= (section.bars - 1) * per;
    const swing = theme.swing && stepInBar % 2 === 1 ? theme.swing * this.stepSeconds : 0;
    const at = time + swing;
    const dur = this.stepSeconds;
    const chord = section.chordAt[within];
    const synth = this.buses.synth;
    const out = this.output;
    const level = this.intensityLevel;

    const lead = pass % 2 === 1 && theme.leadAlt ? theme.leadAlt : theme.lead;
    const note = section.melody.get(within);
    if (note?.midi != null) {
      synth.note(
        lead.instrument,
        out,
        at,
        note.midi + (lead.shift ?? 0),
        note.steps * dur * 0.95,
        (lead.volume ?? 1) * (note.accent ? 1.2 : 1),
        lead.pan ?? 0,
      );
    }
    if (theme.counter && level >= (theme.counter.from ?? 2)) {
      const line = section.counter.get(within);
      if (line?.midi != null) {
        synth.note(
          theme.counter.instrument,
          out,
          at,
          line.midi + (theme.counter.shift ?? 0),
          line.steps * dur * 0.95,
          (theme.counter.volume ?? 0.8) * (line.accent ? 1.15 : 1),
          theme.counter.pan ?? -0.3,
        );
      }
    }

    if (theme.pad && section.chordStarts.has(within)) {
      let length = 1;
      while (within + length < section.bars * per && !section.chordStarts.has(within + length)) {
        length++;
      }
      for (const pitch of voicing(chord, theme.pad.centre)) {
        synth.note(
          theme.pad.instrument,
          out,
          time,
          pitch,
          length * dur,
          (theme.pad.volume ?? 1) * (level === 0 ? 1.2 : 1),
          theme.pad.pan ?? 0,
        );
      }
    }

    this.patternNote(
      theme.bass,
      stepInBar,
      (char) => {
        const root = bassRoot(chord, theme.bass.register);
        const notes = chordNotes(chord, root);
        const pitch =
          char === 'R'
            ? root
            : char === '5'
              ? (notes[2] ?? root + 7)
              : char === '3'
                ? notes[1]
                : char === 'O'
                  ? root + 12
                  : undefined;
        return pitch === undefined ? [] : [pitch];
      },
      at,
      dur,
      0.9,
    );

    if (theme.comp && level >= (theme.comp.from ?? 1)) {
      this.patternNote(
        theme.comp,
        stepInBar,
        (char) => (char === 'x' || char === 'X' ? voicing(chord, theme.comp!.register) : []),
        at,
        dur,
        0.55,
      );
    }
    if (theme.arp && level >= (theme.arp.from ?? 2)) {
      this.patternNote(
        theme.arp,
        stepInBar,
        (char) => {
          const index = Number(char);
          if (!Number.isInteger(index)) return [];
          const tones = voicing(chord, theme.arp!.register);
          return [tones[index % tones.length] + 12 * Math.floor(index / tones.length)];
        },
        at,
        dur,
        0.85,
      );
    }

    if (level >= (theme.drumsFrom ?? 1)) {
      const drums = lastBar && theme.fill ? { ...theme.drums, ...theme.fill } : theme.drums;
      for (const [drum, line] of Object.entries(drums ?? {})) {
        const char = line?.[stepInBar];
        if (!char || char === '.') continue;
        // The hats and shakers only join at full intensity, so playing feels lighter.
        if (
          level < Math.max(2, theme.drumsFrom ?? 1) &&
          (drum === 'hat' || drum === 'shaker' || drum === 'tambourine') &&
          char !== 'X'
        )
          continue;
        const velocity = char === 'X' ? 1.1 : char === 'g' ? 0.4 : 0.8;
        synth.drum(
          drum as Drum,
          out,
          at,
          velocity * 0.8,
          drum === 'hat' || drum === 'shaker' ? 0.25 : 0,
        );
      }
    }
  }

  /** Plays a pattern voice's character for this step, holding it over following `-`s. */
  private patternNote(
    voice: PatternVoice,
    stepInBar: number,
    pitches: (char: string) => number[],
    at: number,
    dur: number,
    gate: number,
  ) {
    const char = voice.pattern[stepInBar];
    if (!char || char === '.' || char === '-') return;
    let length = 1;
    while (voice.pattern[stepInBar + length] === '-') length++;
    const held = char === 'X' || length > 1 ? length * dur * 0.95 : dur * gate;
    for (const pitch of pitches(char)) {
      this.buses.synth.note(
        voice.instrument,
        this.output,
        at,
        pitch + (voice.shift ?? 0),
        held,
        voice.volume ?? 1,
        voice.pan ?? 0,
      );
    }
  }
}
