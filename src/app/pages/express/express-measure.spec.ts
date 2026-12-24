import { appendFileSync } from 'node:fs';
import { it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { createJourney, expressStages, isSound, withComeback } from './express-riddles';
import { effort } from './express-clues';
it('measures', () => {
  for (const stage of expressStages) {
    const t = performance.now();
    let worst = 0;
    let bad = 0;
    let missing = 0;
    const eff: Record<number, number>[] = stage.orders.map(() => ({}));
    const cl: Record<number, number>[] = stage.orders.map(() => ({}));
    const N = 120;
    for (let seed = 0; seed < N; seed++) {
      const s = performance.now();
      const random = seeded(seed * 7 + stage.stage);
      const j = createJourney(stage, random);
      worst = Math.max(worst, performance.now() - s);
      j.riddles.forEach((r, i) => {
        if (r.mode === 'seat') {
          const e = effort(r.deduction);
          eff[i]![e] = (eff[i]![e] ?? 0) + 1;
          cl[i]![r.clues.length] = (cl[i]![r.clues.length] ?? 0) + 1;
          if (!isSound(r)) bad++;
        }
      });
      const w = withComeback(stage, withComeback(stage, j, 0, random), 1, random);
      if (w.riddles.length !== j.riddles.length + 2) missing++;
    }
    appendFileSync(
      '/tmp/measure.txt',
      [
        stage.stage,
        'avg',
        ((performance.now() - t) / N).toFixed(1),
        'worst',
        worst.toFixed(0),
        'bad',
        bad,
        'missing',
        missing,
        JSON.stringify(eff),
        JSON.stringify(cl),
      ].join(' ') + '\n',
    );
  }
}, 300000);
