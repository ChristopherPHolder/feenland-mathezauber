import { describe, expect, it } from 'vite-plus/test';
import { FADE_IN, FADE_OUT, flashesPerSecond, sparkGlow } from './firework-frame';
import {
  adaptLook,
  askFor,
  createPattern,
  createRound,
  ENCORE_GAP,
  FINALE,
  fireworkLevel,
  fireworkLevels,
  fireworkPoints,
  hintFor,
  lookSeconds,
  Pattern,
  PatternKind,
  PACES,
  padNumbers,
  roundStars,
  ROUND_LENGTH,
  seeded,
  sentenceOf,
  signature,
  SLOW_LOOK,
  startLook,
  waysToSee,
  withEncore,
} from './firework-levels';
import { shapePoints } from './firework-outlines';
import { BOOK_SHAPES } from './firework-shapes';
import { burstLight, CHANGE, cloudUp, COVER, flightAt, groupShown } from './firework-story';

const KINDS: PatternKind[] = [
  'dice',
  'small',
  'five',
  'tenFrame',
  'makeTen',
  'twoDice',
  'tenAnd',
  'double',
  'nearMore',
  'nearLess',
  'twenty',
  'stars',
  'hidden',
  'turns',
  'out',
  'in',
  'longer',
  'three',
  'equal',
  'tens',
];

function many(kind: PatternKind, count = 300, jitter = false): Pattern[] {
  const random = seeded(kind.length * 97 + count);
  return Array.from({ length: count }, () => createPattern(kind, { jitter }, random));
}

const sum = (parts: readonly number[]) => parts.reduce((a, b) => a + b, 0);
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;

describe('firework patterns', () => {
  it('shows exactly as many sparks as the parts add up to, for every kind', () => {
    for (const kind of KINDS)
      for (const pattern of many(kind)) {
        if (kind === 'stars') {
          const stars = pattern.sparks.filter((s) => pattern.shapes[s.burst] === 'star');
          expect(stars).toHaveLength(pattern.answer);
          expect(pattern.sparks.length).toBeGreaterThan(stars.length);
        } else if (kind === 'hidden') {
          const [seen, hidden] = [0, 1].map((b) => pattern.sparks.filter((s) => s.burst === b));
          expect(pattern.parts).toEqual([seen.length, hidden.length]);
          expect(pattern.answer).toBe(hidden.length);
          expect(pattern.total).toBe(pattern.sparks.length);
        } else if (pattern.sign === '−') {
          expect(pattern.parts[0] - pattern.parts[1]).toBe(pattern.answer);
        } else if (pattern.sign === '×') {
          expect(pattern.parts[0] * pattern.parts[1]).toBe(pattern.answer);
          expect(pattern.sparks.length).toBe(pattern.answer);
        } else if (kind === 'makeTen') {
          expect(pattern.sparks.length + pattern.empty.length).toBe(10);
          expect(pattern.answer).toBe(pattern.empty.length);
          expect(sum(pattern.parts)).toBe(10);
        } else {
          expect(pattern.sparks.length).toBe(pattern.answer);
          expect(sum(pattern.parts)).toBe(pattern.answer);
        }
      }
  });

  it('keeps answers in each kind’s range', () => {
    const ranges: Record<PatternKind, [number, number]> = {
      dice: [1, 6],
      small: [1, 5],
      five: [5, 10],
      tenFrame: [1, 10],
      makeTen: [0, 9],
      twoDice: [2, 12],
      tenAnd: [11, 20],
      double: [2, 20],
      nearMore: [3, 19],
      nearLess: [3, 19],
      twenty: [11, 20],
      stars: [1, 6],
      hidden: [1, 6],
      turns: [3, 15],
      out: [1, 11],
      in: [4, 13],
      longer: [1, 6],
      three: [11, 16],
      equal: [4, 20],
      tens: [21, 59],
    };
    for (const kind of KINDS)
      for (const { answer } of many(kind)) {
        expect(answer).toBeGreaterThanOrEqual(ranges[kind][0]);
        expect(answer).toBeLessThanOrEqual(ranges[kind][1]);
      }
  });

  it('never puts two sparks on top of each other, even with jitter', () => {
    for (const kind of KINDS)
      for (const pattern of many(kind, 200, true)) {
        const places = [...pattern.sparks, ...pattern.empty];
        for (let i = 0; i < places.length; i++)
          for (let j = i + 1; j < places.length; j++)
            expect(
              Math.hypot(places[i].x - places[j].x, places[i].y - places[j].y),
            ).toBeGreaterThan(0.6);
      }
  });

  it('always has a full five in a five-structure', () => {
    for (const pattern of many('five')) {
      expect(pattern.parts[0]).toBe(5);
      expect(pattern.sparks.filter((s) => s.group === 0)).toHaveLength(5);
    }
  });

  it('draws doubles as a true mirror image', () => {
    for (const pattern of many('double')) {
      const left = pattern.sparks.filter((s) => s.burst === 0);
      const right = pattern.sparks.filter((s) => s.burst === 1);
      expect(left.length).toBe(right.length);
      // Mirror the left burst about the gap between the bursts: every spark lands on a right one.
      const mid = (Math.max(...left.map((s) => s.x)) + Math.min(...right.map((s) => s.x))) / 2;
      for (const spark of left)
        expect(right.some((r) => near(r.x, 2 * mid - spark.x) && near(r.y, spark.y))).toBe(true);
    }
  });

  it('gives a near double exactly one extra spark, or one gap, on one side', () => {
    for (const pattern of many('nearMore')) {
      const counts = [0, 1].map((b) => pattern.sparks.filter((s) => s.burst === b).length);
      expect(Math.abs(counts[0] - counts[1])).toBe(1);
      expect(pattern.empty).toHaveLength(0);
    }
    for (const pattern of many('nearLess')) {
      const counts = [0, 1].map((b) => pattern.sparks.filter((s) => s.burst === b).length);
      expect(Math.abs(counts[0] - counts[1])).toBe(1);
      expect(pattern.empty).toHaveLength(1);
    }
  });

  it('separates two bursts by space and by spark shape, never by colour alone', () => {
    for (const kind of ['twoDice', 'tenAnd', 'double', 'nearMore'] as const)
      for (const pattern of many(kind)) {
        expect(pattern.bursts).toBe(2);
        expect(pattern.shapes[0]).not.toBe(pattern.shapes[1]);
        const leftEdge = Math.max(...pattern.sparks.filter((s) => s.burst === 0).map((s) => s.x));
        const rightEdge = Math.min(...pattern.sparks.filter((s) => s.burst === 1).map((s) => s.x));
        expect(rightEdge - leftEdge).toBeGreaterThan(1.5);
      }
  });

  it('turns and mirrors pictures without changing the count', () => {
    const shapes = new Set(
      many('dice', 400)
        .filter((p) => p.answer === 6)
        .map(signature),
    );
    expect(shapes.size).toBeGreaterThan(1);
  });

  it('never shows the same picture, answer or colour twice in a row', () => {
    for (const level of fireworkLevels) {
      const round = createRound(level, seeded(level.level));
      expect(round).toHaveLength(ROUND_LENGTH + 1);
      for (let i = 1; i < round.length; i++) {
        expect(signature(round[i])).not.toBe(signature(round[i - 1]));
        expect(round[i].hue).not.toBe(round[i - 1].hue);
      }
      const repeats = round.filter((p, i) => i > 0 && p.answer === round[i - 1].answer);
      expect(repeats.length).toBeLessThanOrEqual(1);
    }
  });

  it('replays the same round from the same seed', () => {
    const level = fireworkLevel('fireworks-7')!;
    expect(createRound(level, seeded(4)).map(signature)).toEqual(
      createRound(level, seeded(4)).map(signature),
    );
  });

  it('only asks for answers that are on the level’s pad', () => {
    for (const level of fireworkLevels) {
      const pad = padNumbers(level);
      for (let seed = 0; seed < 20; seed++)
        for (const pattern of createRound(level, seeded(seed)))
          expect(pad).toContain(pattern.answer);
    }
  });

  it('has twenty levels with stable ids, easiest first, and a book shape each', () => {
    expect(fireworkLevels.map((l) => l.level)).toEqual([
      1, 2, 13, 3, 4, 5, 14, 6, 7, 15, 8, 9, 10, 16, 17, 11, 18, 19, 20, 12,
    ]);
    expect(new Set(fireworkLevels.map((l) => l.shape)).size).toBe(20);
    // The first twelve keep the shapes they gave before there were more.
    expect(fireworkLevel('fireworks-5')?.shape).toBe('moon');
    expect(fireworkLevel('fireworks-12')?.shape).toBe('sun');
    expect(fireworkLevel('fireworks-12')?.mastery).toBe(3);
    expect(fireworkLevel('fireworks-21')).toBeUndefined();
    expect(fireworkLevel('fireworks-01')).toBeUndefined();
  });
});

describe('the fireworks that ask something of their own', () => {
  it('writes a sentence that is true, with the sign of its sum', () => {
    for (const kind of KINDS)
      for (const pattern of many(kind, 60)) {
        const text = sentenceOf(pattern);
        if (!text.includes('=')) {
          expect(text).toBe(String(pattern.answer));
          continue;
        }
        const [left, right] = text.split(' = ');
        const numbers = left.split(/ [+−×] /).map(Number);
        const value = left.includes('−')
          ? numbers[0] - numbers[1]
          : left.includes('×')
            ? numbers[0] * numbers[1]
            : sum(numbers);
        expect(value).toBe(Number(right));
        // The answer is in the sentence: it is what the child gave.
        expect([...numbers, Number(right)]).toContain(pattern.answer);
      }
    expect(sentenceOf(many('equal', 1)[0], '·')).toMatch(/^\d · \d = \d+$/);
  });

  it('keeps the stars apart by their shape and outlines nothing but them', () => {
    for (const pattern of many('stars')) {
      expect(pattern.pale).toBe(true);
      const [box] = pattern.groups;
      expect(pattern.groups).toHaveLength(1);
      const inside = pattern.sparks.filter((s) => {
        const dx = s.x - box.x;
        const dy = s.y - box.y;
        const x = dx * Math.cos(box.angle) + dy * Math.sin(box.angle);
        const y = dy * Math.cos(box.angle) - dx * Math.sin(box.angle);
        return Math.abs(x) < box.w / 2 && Math.abs(y) < box.h / 2;
      });
      expect(inside).toHaveLength(pattern.answer);
      expect(inside.every((s) => s.burst === 0)).toBe(true);
    }
  });

  it('hides sparks behind a cloud that covers them and is always the same size', () => {
    const sizes = new Set<string>();
    for (const pattern of many('hidden', 300, true)) {
      const cloud = pattern.cloud!;
      sizes.add(`${cloud.w}x${cloud.h}`);
      for (const spark of pattern.sparks) {
        const under =
          Math.abs(spark.x - cloud.x) < cloud.w / 2 - 0.4 &&
          Math.abs(spark.y - cloud.y) < cloud.h / 2 - 0.4;
        const clear = Math.abs(spark.x - cloud.x) > cloud.w / 2 + 0.4;
        expect(spark.burst === 1 ? under : clear).toBe(true);
      }
      for (const phase of ['launch', 'look', 'fade', 'gone'] as const) {
        expect(cloudUp(pattern, phase)).toBe(true);
        expect(burstLight(pattern, 1, phase, 0)).toBe(0);
        expect(groupShown(pattern, 1, phase, 0)).toBe(false);
      }
      expect(burstLight(pattern, 1, 'bloom', 0)).toBe(1);
    }
    expect(sizes.size).toBe(1);
  });

  it('covers the whole picture before sparks fall out of the cloud or fly in', () => {
    for (const kind of ['out', 'in'] as const)
      for (const pattern of many(kind, 200, true)) {
        const cloud = pattern.cloud!;
        for (const spark of pattern.sparks) {
          expect(Math.abs(spark.x - cloud.x)).toBeLessThan(cloud.w / 2 - 0.4);
          expect(Math.abs(spark.y - cloud.y)).toBeLessThan(cloud.h / 2 - 0.4);
        }
        // Exactly the sparks that change the number are to be seen, clear of the cloud.
        const moving = pattern.sparks.filter((s) => s.burst === 1).length;
        expect(moving).toBe(pattern.parts[1]);
        expect(pattern.drops).toHaveLength(moving);
        const at = { x: 0, y: 0, light: 0 };
        for (const calm of [false, true])
          for (let i = 0; i < moving; i++) {
            flightAt(pattern, i, 1.6, calm, at);
            expect(at.light).toBeGreaterThan(0.95);
            const side = kind === 'out' ? -1 : 1;
            expect((at.y - cloud.y) * side).toBeGreaterThan(cloud.h / 2 + 0.4);
            // Before the cloud has closed and at the end nothing is on its way.
            expect(flightAt(pattern, i, COVER - 0.01, calm, at).light).toBe(0);
            expect(flightAt(pattern, i, CHANGE, calm, at).light).toBe(0);
          }
        // Under the cloud everything is dark, so the number cannot be read off afterwards.
        for (const burst of [0, 1]) expect(burstLight(pattern, burst, 'gone', 1)).toBe(0);
      }
  });

  it('shows two rockets one after the other, never both before the answer', () => {
    for (const pattern of many('turns', 40)) {
      for (const phase of ['look', 'fade'] as const)
        for (const step of [0, 1] as const)
          expect([0, 1].map((burst) => burstLight(pattern, burst, phase, step))).toEqual(
            step === 0 ? [1, 0] : [0, 1],
          );
      expect([0, 1].map((burst) => burstLight(pattern, burst, 'bloom', 1))).toEqual([1, 1]);
    }
  });

  it('stands the two rows over each other, so what sticks out is the answer', () => {
    for (const pattern of many('longer')) {
      const rows = [0, 1].map((b) => pattern.sparks.filter((s) => s.burst === b));
      const [short, long] = [...rows].sort((a, b) => a.length - b.length);
      const alone = long.filter((s) => !short.some((other) => near(other.x, s.x)));
      expect(alone).toHaveLength(pattern.answer);
      expect(long.length - short.length).toBe(pattern.answer);
    }
  });

  it('has a pair that makes ten among three bursts', () => {
    for (const pattern of many('three')) {
      const counts = [0, 1, 2].map((b) => pattern.sparks.filter((s) => s.burst === b).length);
      const inOrder = (all: readonly number[]) => [...all].sort((a, b) => a - b);
      expect(inOrder(counts)).toEqual(inOrder(pattern.parts));
      expect(pattern.parts[0] + pattern.parts[1]).toBe(10);
      expect(pattern.answer).toBe(10 + pattern.parts[2]);
    }
  });

  it('lays three bursts in one row where the sky is wide', () => {
    const width = (p: Pattern) =>
      Math.max(...p.sparks.map((s) => s.x)) - Math.min(...p.sparks.map((s) => s.x));
    for (let seed = 1; seed < 40; seed++) {
      const [tall, wide] = [false, true].map((w) =>
        createPattern('three', { wide: w }, seeded(seed)),
      );
      expect(wide.answer).toBe(tall.answer);
      expect(width(wide)).toBeGreaterThan(width(tall));
    }
  });

  it('draws the same burst over and over, up to five times', () => {
    for (const pattern of many('equal')) {
      const [bursts, n] = pattern.parts;
      const picture = (b: number) => {
        const sparks = pattern.sparks.filter((s) => s.burst === b);
        const left = Math.min(...sparks.map((s) => s.x));
        const low = Math.min(...sparks.map((s) => s.y));
        return sparks.map((s) => `${(s.x - left).toFixed(3)},${(s.y - low).toFixed(3)}`).join(' ');
      };
      expect(pattern.sparks.filter((s) => s.burst === 0)).toHaveLength(n);
      for (let b = 0; b < bursts; b++) expect(picture(b)).toBe(picture(0));
      expect(new Set(pattern.shapes).size).toBe(1);
    }
  });

  it('frames every full row of ten and leaves the rest open', () => {
    for (const pattern of many('tens')) {
      const [tens, ones] = pattern.parts;
      expect(pattern.frames).toHaveLength(tens / 10);
      for (const frame of pattern.frames)
        expect(pattern.sparks.filter((s) => Math.abs(s.y - frame.y) < frame.h / 2)).toHaveLength(
          10,
        );
      expect(pattern.sparks.filter((s) => s.group === 1)).toHaveLength(ones);
    }
  });

  it('gives bigger pictures a longer look', () => {
    const look = startLook('pop', fireworkLevel('fireworks-20')!);
    const [small, big] = (['twenty', 'tens'] as const).map((kind) =>
      lookSeconds(look, createPattern(kind, {}, seeded(2)), 0),
    );
    expect(big).toBeGreaterThan(small + 0.5);
  });

  it('asks its own question and helps with its own structure', () => {
    expect(askFor({ kind: 'dice' })).toBe('ask');
    const own: PatternKind[] = ['stars', 'hidden', 'turns', 'out', 'in', 'longer'];
    expect(new Set(own.map((kind) => askFor({ kind }))).size).toBe(own.length);
    const hints = KINDS.map((kind) => hintFor(createPattern(kind, {}, seeded(3)), 2, 99));
    expect(hints).not.toContain(undefined);
    expect(new Set(hints.slice(11)).size).toBe(9);
  });
});

describe('the look time', () => {
  const level = fireworkLevel('fireworks-1')!;

  it('starts at the pace’s base on level 1', () => {
    expect(startLook('gentle', level).seconds).toBe(3);
    expect(startLook('glow', level).seconds).toBe(2);
    expect(startLook('pop', level).seconds).toBe(1.5);
  });

  it('gets quicker level by level, too short to count one by one on the grand show', () => {
    for (const pace of PACES) {
      const looks = fireworkLevels.map((l) => startLook(pace.id, l).seconds);
      for (let i = 1; i < looks.length; i++) expect(looks[i]).toBeLessThanOrEqual(looks[i - 1]);
      expect(looks.at(-1)).toBeLessThan(looks[0]);
      // A strong child can still go quicker than the last level starts.
      expect(looks.at(-1)).toBeGreaterThan(pace.min);
    }
    expect(startLook('gentle', fireworkLevel('fireworks-12')!).seconds).toBe(1.9);
    expect(startLook('glow', fireworkLevel('fireworks-12')!).seconds).toBe(1.3);
    expect(startLook('pop', fireworkLevel('fireworks-12')!).seconds).toBe(0.9);
  });

  it('shortens after three first looks in a row, and lengthens after a miss or a peek', () => {
    let look = startLook('glow', level);
    look = adaptLook('glow', look, 'firstLook');
    look = adaptLook('glow', look, 'firstLook');
    expect(look.seconds).toBe(2);
    look = adaptLook('glow', look, 'firstLook');
    expect(look.seconds).toBe(1.8);
    expect(adaptLook('glow', look, 'miss').seconds).toBe(2.1);
    expect(adaptLook('glow', look, 'peek').seconds).toBe(2.1);
    expect(adaptLook('glow', look, 'miss').run).toBe(0);
  });

  it('stays inside the pace’s range', () => {
    for (const pace of PACES) {
      let look = startLook(pace.id, level);
      for (let i = 0; i < 40; i++) look = adaptLook(pace.id, look, 'firstLook');
      expect(look.seconds).toBe(pace.min);
      for (let i = 0; i < 40; i++) look = adaptLook(pace.id, look, 'miss');
      expect(look.seconds).toBe(pace.max);
    }
  });

  it('holds two bursts a little longer, and slows right down after a third miss', () => {
    const look = startLook('pop', level);
    const one = createPattern('dice', {}, seeded(1));
    const two = createPattern('twoDice', {}, seeded(1));
    expect(lookSeconds(look, two, 0)).toBeGreaterThan(lookSeconds(look, one, 0));
    expect(lookSeconds(look, one, 3)).toBe(SLOW_LOOK);
  });
});

describe('flash safety', () => {
  const STEP = 1 / 120;

  function trace(events: readonly number[], look: number, length: number) {
    return Array.from({ length: Math.round(length / STEP) }, (_, i) => {
      const t = i * STEP;
      const started = events.filter((at) => at <= t);
      return started.length ? sparkGlow(t - started.at(-1)!, look) : 0;
    });
  }

  it('glows up and dims smoothly, never cutting in or out', () => {
    expect(FADE_IN).toBeGreaterThanOrEqual(0.25);
    expect(FADE_OUT).toBeGreaterThanOrEqual(0.5);
    for (let t = 0; t < 3; t += STEP)
      expect(Math.abs(sparkGlow(t + STEP, 1) - sparkGlow(t, 1))).toBeLessThan(0.1);
  });

  it('stays at three flashes a second or fewer, even with the shortest look and quick peeks', () => {
    // A burst, a peek as soon as it has faded, a miss and its re-burst, then the next firework.
    const look = Math.min(...PACES.map((p) => p.min));
    const fadeDone = look + FADE_OUT;
    const events = [0, fadeDone, 2 * fadeDone, 3 * fadeDone + 0.2];
    expect(flashesPerSecond(trace(events, look, 8), STEP)).toBeLessThanOrEqual(3);
  });

  it('counts a real strobe as more than three flashes', () => {
    const strobe = Array.from({ length: 240 }, (_, i) => (Math.floor(i / 12) % 2 ? 1 : 0));
    expect(flashesPerSecond(strobe, STEP)).toBeGreaterThan(3);
  });
});

describe('points, stars and help', () => {
  it('pays a first-look bonus, doubles in the Big show and triples in the finale', () => {
    expect(fireworkPoints({ firstLook: false, bigShow: false, finale: false })).toBe(10);
    expect(fireworkPoints({ firstLook: true, bigShow: false, finale: false })).toBe(20);
    expect(fireworkPoints({ firstLook: true, bigShow: true, finale: false })).toBe(40);
    expect(fireworkPoints({ firstLook: true, bigShow: false, finale: true })).toBe(60);
  });

  it('gives stars for first looks, and one for finishing', () => {
    expect(roundStars(12)).toBe(3);
    expect(roundStars(10)).toBe(3);
    expect(roundStars(7)).toBe(2);
    expect(roundStars(0)).toBe(1);
  });

  it('helps by structure and try, never by the answer', () => {
    const tenFrame = createPattern('tenFrame', {}, seeded(3));
    expect(hintFor(tenFrame, 1, 99)).toBe('lookAgain');
    expect(hintFor(tenFrame, 2, 99)).toBe('hintFive');
    // The same structure gets the same help whatever its count.
    const others = many('tenFrame', 30).map((p) => hintFor(p, 2, 0));
    expect(new Set(others)).toEqual(new Set(['hintFive']));
    expect(hintFor(createPattern('double', {}, seeded(1)), 2, 0)).toBe('hintMirror');
  });

  it('reminds a near double answered one off to look for the extra spark', () => {
    const pattern = createPattern('nearMore', {}, seeded(5));
    expect(hintFor(pattern, 1, pattern.answer + 1)).toBe('nearMore');
    expect(hintFor(pattern, 1, pattern.answer - 1)).toBe('nearMore');
    expect(hintFor(pattern, 1, pattern.answer + 3)).toBe('lookAgain');
  });

  it('offers three or four honest ways to have seen it, "I counted" last', () => {
    for (const kind of KINDS)
      for (const pattern of many(kind, 40)) {
        const ways = waysToSee(pattern, seeded(2));
        expect(ways.length).toBeGreaterThanOrEqual(2);
        expect(ways.length).toBeLessThanOrEqual(4);
        expect(ways.at(-1)).toEqual({ kind: 'counted' });
        for (const way of ways)
          if (way.kind === 'parts') expect(sum(way.parts)).toBe(pattern.total ?? pattern.answer);
          else if (way.kind === 'times') expect(way.bursts * way.n).toBe(pattern.answer);
          else if (way.kind === 'tens') expect(way.tens * 10 + way.n).toBe(pattern.answer);
          else if (way.kind === 'takeAway' || way.kind === 'upTo')
            expect(way.n <= (pattern.total ?? 10) || way.n - way.from > 0).toBe(true);
      }
  });

  it('offers each way once, whatever the order of its parts', () => {
    for (const kind of KINDS)
      for (const pattern of many(kind, 60)) {
        const parts = waysToSee(pattern, seeded(4))
          .filter((way) => way.kind === 'parts')
          .map((way) => [...way.parts].sort((a, b) => a - b).join('+'));
        expect(new Set(parts).size).toBe(parts.length);
      }
  });
});

describe('encores', () => {
  const level = fireworkLevel('fireworks-10')!;

  it('brings a missed number back a few fireworks later, in a fresh picture', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const round = createRound(level, seeded(seed));
      const after = withEncore(round, 2, level.jitter, seeded(seed + 100));
      const changed = after.flatMap((pattern, i) => (pattern === round[i] ? [] : [i]));
      expect(changed).toHaveLength(1);
      const [at] = changed;
      expect(at).toBeGreaterThanOrEqual(4);
      expect(at).toBeLessThan(FINALE);
      expect(Math.abs(at - 2 - ENCORE_GAP)).toBeLessThanOrEqual(3);
      expect(after[at].encore).toBe(true);
      expect(after[at].kind).toBe(round[2].kind);
      expect(after[at].answer).toBe(round[2].answer);
      // Never right next to the same answer.
      expect(after[at - 1].answer).not.toBe(round[2].answer);
      expect(after[at + 1].answer).not.toBe(round[2].answer);
    }
  });

  it('never touches the finale, and leaves a round alone with no room left', () => {
    const round = createRound(level, seeded(9));
    expect(withEncore(round, FINALE - 2, true, seeded(1))).toBe(round);
    expect(withEncore(round, FINALE - 1, true, seeded(1))).toBe(round);
    const after = withEncore(round, 8, true, seeded(1));
    expect(after[FINALE]).toBe(round[FINALE]);
  });

  it('does not replace an encore with another one', () => {
    let round: readonly Pattern[] = createRound(level, seeded(11));
    round = withEncore(round, 0, true, seeded(2));
    const first = round.findIndex((pattern) => pattern.encore);
    round = withEncore(round, 1, true, seeded(3));
    expect(round[first].encore).toBe(true);
    expect(round.filter((pattern) => pattern.encore)).toHaveLength(2);
  });
});

describe('the firework book', () => {
  it('draws every shape inside its box', () => {
    for (const shape of BOOK_SHAPES)
      for (const point of shapePoints(shape, 60)) {
        expect(Math.abs(point.x)).toBeLessThanOrEqual(1.3);
        expect(Math.abs(point.y)).toBeLessThanOrEqual(1.3);
      }
  });
});
