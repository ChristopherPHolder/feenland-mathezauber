import { compileScore, type Score } from './score';

const name = (midi: number) =>
  ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'][midi % 12] +
  (Math.floor(midi / 12) - 1);

/**
 * Listens to a score on paper, for the specs: notes held for a beat or more that rub a semitone
 * against the chord or against another player, and leads that climb where they turn shrill.
 */
export function checkScore(score: Score, { ceiling = 86, floor = 34 } = {}): string[] {
  const { sections } = compileScore(score);
  const found: string[] = [];
  const beat = score.stepsPerBeat;
  for (const [title, section] of sections) {
    const place = (step: number) =>
      `${title} bar ${Math.floor(step / score.stepsPerBar) + 1} step ${(step % score.stepsPerBar) + 1}`;
    const held: { part: string; from: number; to: number; midi: number }[] = [];
    for (const [part, line] of section.lines) {
      const leads = score.parts[part].as === 'line';
      let last: number | undefined;
      for (const note of line.values()) {
        const top = Math.max(...note.pitches);
        if (top > ceiling || Math.min(...note.pitches) < floor)
          found.push(`${place(note.step)}: ${part} plays ${name(top)}`);
        if (leads && note.joined && last !== undefined && Math.abs(top - last) > 12)
          found.push(`${place(note.step)}: ${part} leaps ${name(last)}–${name(top)}`);
        last = top;
        for (const midi of note.pitches) {
          held.push({ part, from: note.step, to: note.step + note.steps, midi });
          if (note.steps < beat) continue;
          // Every chord the note sounds over for at least a beat.
          const chords = new Map<(typeof section.chordAt)[number], number>();
          for (let s = note.step; s < note.step + note.steps; s++) {
            const chord = section.chordAt[s];
            if (chord) chords.set(chord, (chords.get(chord) ?? 0) + 1);
          }
          for (const [chord, steps] of chords) {
            if (steps < beat) continue;
            const tones = chord.intervals.map((interval) => (chord.root + interval) % 12);
            if (tones.includes(midi % 12)) continue;
            // A semitone above a chord tone is the harsh one; below it is a sweet major seventh.
            if (tones.includes((midi + 11) % 12))
              found.push(`${place(note.step)}: ${part} holds ${name(midi)} against the chord`);
          }
        }
      }
    }
    held.sort((a, b) => a.from - b.from);
    held.forEach((a, i) => {
      for (const b of held.slice(i + 1)) {
        if (b.from >= a.to) break;
        const together = Math.min(a.to, b.to) - b.from;
        if (a.part === b.part || together < beat) continue;
        const gap = Math.abs(a.midi - b.midi);
        if (gap === 1 || gap === 13)
          found.push(`${place(b.from)}: ${a.part} ${name(a.midi)} rubs ${b.part} ${name(b.midi)}`);
      }
    });
  }
  return found;
}
