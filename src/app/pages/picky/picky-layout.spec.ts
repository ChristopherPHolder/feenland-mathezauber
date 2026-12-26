import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { FLY, type Meal, needsOfTask, SERVES } from './picky-frame';
import { flight, mouthOf, pickyLayout, project, trackInset } from './picky-layout';
import { awayAt, biteAt, faceAt } from './picky-meal';
import { TOY_NAMES as NAMES } from '../../shared/toys/toy-names';
import { openRound, pickyStages } from './picky-stages';

/** The box of the scene on the windows that children play in. */
const BOXES = [
  ['a phone', 390, 480],
  ['a phone with its bars', 390, 390],
  ['the smallest phone', 320, 300],
  ['a small phone on its side', 340, 250],
  ['a phone on its side', 520, 300],
  ['an iPad on its side', 690, 590],
  ['an iPad', 768, 660],
  ['a desk', 860, 700],
] as const;
/** One table of every kind there is in a level. */
const tables = pickyStages.flatMap((level) =>
  openRound(level, NAMES.de, seeded(level.stage))
    .slice(0, level.parts.length)
    .map((task) => [level.stage, task] as const),
);

describe('where everything is', () => {
  for (const [name, width, height] of BOXES)
    for (const timed of [false, true])
      it(`fits on ${name}${timed ? ', under the time track' : ''}`, () => {
        for (const [stage, task] of tables) {
          const what = `level ${stage}`;
          const layout = pickyLayout(width, height, needsOfTask(task, timed));
          const { cell, places, cards, guests } = layout;
          expect(places, what).toHaveLength(task.things.length);
          expect(cards, what).toHaveLength(task.cards[0]!.length);
          expect(guests, what).toHaveLength(task.rules.length);
          const half = cell * 0.44;
          const spots = places.map((place) => project(layout, place));
          for (const { x, y } of spots) {
            expect(x - half, what).toBeGreaterThanOrEqual(-2);
            expect(x + half, what).toBeLessThanOrEqual(width + 2);
            // On the table, and not below its edge.
            expect(y - half, what).toBeGreaterThanOrEqual(layout.cy - 2);
            expect(y + half, what).toBeLessThanOrEqual(height + 2);
          }
          for (const { x, y, w, h } of cards) {
            expect(x, what).toBeGreaterThanOrEqual(0);
            expect(x + w, what).toBeLessThanOrEqual(width);
            expect(y + h, what).toBeLessThanOrEqual(height);
            expect(Math.min(w, h), what).toBeGreaterThanOrEqual(38);
            // With only a few bites everything lies side by side.
            if (task.kind === 'bites')
              for (const spot of spots) expect(spot.y + half, what).toBeLessThanOrEqual(y + 4);
          }
          places.forEach((a, n) => {
            for (const b of places.slice(n + 1))
              expect(Math.hypot(a.x - b.x, a.y - b.y), what).toBeGreaterThan(0.95);
          });
          // The mouth is where it can be seen: nothing on the way is half out of the picture.
          guests.forEach((_, n) => {
            const { x, y } = project(layout, mouthOf(layout, n));
            expect(x, what).toBeGreaterThan(0);
            expect(x, what).toBeLessThan(width);
            expect(y, what).toBeGreaterThan(timed ? trackInset(height) : 0);
          });
        }
      });

  it('has things that a finger can hit on every phone', () => {
    for (const [stage, task] of tables) {
      const { cell } = pickyLayout(320, 300, needsOfTask(task, false));
      expect(cell * 0.98, `level ${stage}`).toBeGreaterThanOrEqual(40);
    }
  });
  it('keeps the things big and the words of the answers readable at the same time', () => {
    const six = tables.find(([stage]) => stage === 8)!;
    for (const [name, width, height] of BOXES) {
      const { cards, cell } = pickyLayout(width, height, needsOfTask(six[1], false));
      expect(cards[0]!.w, name).toBeGreaterThanOrEqual(cell < 60 ? 86 : 120);
    }
    // The smallest phone on its side.
    const { cell } = pickyLayout(316, 226, needsOfTask(six[1], false));
    expect(cell).toBeGreaterThan(33);
  });
  it('leaves room for horns and ears in a film', () => {
    const [[, task]] = tables as [(typeof tables)[number]];
    const layout = pickyLayout(560, 304, needsOfTask(task, false, true));
    const [{ y, size }] = layout.guests as [(typeof layout.guests)[number]];
    expect(project(layout, { x: 0, y: y - 2.35 * size }).y).toBeGreaterThanOrEqual(0);
  });
});

describe('how it is eaten', () => {
  const at = pickyLayout(560, 420, {
    guests: 2,
    things: 4,
    cards: 3,
    together: false,
    words: false,
    timed: false,
  });
  const meal = (to: Meal['to'], who: Meal['who']): Meal => ({
    n: 1,
    id: 'apple',
    place: 1,
    to,
    who,
  });

  it('flies in a bow from the plate to the mouth', () => {
    const [from, to] = [at.places[1]!, mouthOf(at, 0)];
    expect(flight(from, to, 0).x).toBeCloseTo(from.x);
    expect(flight(from, to, 1).y).toBeCloseTo(to.y);
    const yum = meal(1, 1);
    expect(biteAt(yum, at, 0, 0)).toMatchObject({ x: from.x, size: 1 });
    expect(biteAt(yum, at, 0, FLY + 0.01)).toBeNull();
    // The other one gets nothing, and does nothing.
    expect(biteAt(yum, at, 1, 0.1)).toBeNull();
    expect(faceAt(yum, 1, 0.1)).toBeNull();
  });
  it('comes out again when nobody asked for it', () => {
    const bah = meal(1, 0);
    expect(faceAt(bah, 0, FLY + 0.2)).toMatchObject({ mouth: 'bah' });
    expect(faceAt(meal(1, 1), 0, FLY + 0.2)).toMatchObject({ mouth: 'chew' });
    const out = biteAt(bah, at, 0, FLY + 0.5);
    expect(out).not.toBeNull();
    expect(out!.y).toBeGreaterThan(mouthOf(at, 0).y - 2);
  });
  it('gets to whoever was left out before the next move', () => {
    const late = meal(1, 3);
    const times = Array.from({ length: 60 }, (_, n) => (n / 60) * (SERVES + 0.6));
    expect(biteAt(late, at, 1, 0.1)).toBeNull();
    expect(times.some((t) => biteAt(late, at, 1, t) !== null)).toBe(true);
  });
  it('takes away what nobody wants', () => {
    const from = { x: 0, y: 1 };
    expect(awayAt(from, 0, 0, 1)).toMatchObject({ x: 0, y: 1, size: 1 });
    expect(awayAt(from, 0, 0.9, 1)!.y).toBeGreaterThan(3);
    expect(awayAt(from, 0, 1, 1)).toBeNull();
  });
});
