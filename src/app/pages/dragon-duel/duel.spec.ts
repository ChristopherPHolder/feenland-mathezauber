import { describe, expect, it } from 'vite-plus/test';
import { factKey } from '../../core/facts/fact-key';
import {
  answer,
  charge,
  chargeSeconds,
  COMEBACK_AFTER,
  damageFor,
  Duel,
  duelLevels,
  duelPoints,
  duelSprite,
  duelStars,
  HEARTS,
  parseDuelPace,
  POINTS,
  POWER_STREAK,
  REMATCH_ENERGY,
  SPRITES,
  startDuel,
  WRONG_CHARGE,
  ZAP_HEAL,
} from './duel';
import { duelQuestion, DuelSkill, reshuffled, shownSum, sumKey, Tier } from './duel-questions';

const seeded =
  (seed = 7) =>
  () =>
    ((seed = (seed * 48271) % 2147483647) % 1000) / 1000;
const wrong = (duel: Duel, nth = 0) =>
  duel.question.choices.filter((value) => value !== duel.question.answer)[nth];
const pebble = SPRITES[0];

/** Works out a sum's real value from its text, to check every generated question. */
function solve(text: string): number {
  const [left, right] = text.split(' = ');
  const value = (expression: string) => {
    const [a, op, b, , c] = expression.split(' ');
    if (c) return Number(a) + Number(b) + Number(c);
    if (op === '+') return Number(a) + Number(b);
    if (op === '−') return Number(a) - Number(b);
    return Number(a) * Number(b);
  };
  if (!right) return value(left);
  const [a, op, b] = left.split(' ');
  const total = Number(right);
  if (a === '?') return op === '+' ? total - Number(b) : total + Number(b);
  return op === '+' ? total - Number(a) : Number(a) - total;
}

describe('duel questions', () => {
  const ranges: Record<DuelSkill, [number, number]> = {
    add10: [2, 10],
    take10: [1, 9],
    plusMinus20: [1, 20],
    doubles: [6, 21],
    tens100: [10, 100],
    times: [1, 100],
    missing: [1, 20],
    mixed: [1, 100],
  };
  for (const [skill, [min, max]] of Object.entries(ranges) as [DuelSkill, [number, number]][]) {
    it(`asks right ${skill} sums with four different choices`, () => {
      const random = seeded(skill.length * 13);
      for (let i = 0; i < 450; i++) {
        const q = duelQuestion(skill, (i % 3) as Tier, random);
        expect(solve(q.text)).toBe(q.answer);
        expect(q.answer).toBeGreaterThanOrEqual(min);
        expect(q.answer).toBeLessThanOrEqual(max);
        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices).size).toBe(4);
        expect(q.choices.filter((choice) => choice === q.answer)).toHaveLength(1);
        expect(q.choices.every((choice) => choice >= 0)).toBe(true);
      }
    });
  }

  it('times tables stay in the 2, 5 and 10 rows', () => {
    const random = seeded(3);
    for (let i = 0; i < 200; i++) {
      const [a, , b] = duelQuestion('times', (i % 3) as Tier, random)
        .text.split(' ')
        .map(Number);
      expect([2, 5, 10].includes(a) || [2, 5, 10].includes(b)).toBe(true);
    }
  });

  it('avoids the sums it is told to, turned-round twins included', () => {
    const random = seeded(11);
    const recent: string[] = [];
    for (let i = 0; i < 200; i++) {
      const next = duelQuestion('add10', 1, random, recent);
      expect(recent).not.toContain(next.key);
      recent.push(next.key);
      recent.splice(0, recent.length - 4);
    }
    expect(sumKey('4 + 3')).toBe(sumKey('3 + 4'));
    expect(sumKey('5 × 7')).toBe(sumKey('7 × 5'));
    expect(sumKey('9 − 4')).not.toBe(sumKey('4 − 9'));
  });

  it('starts adding at sums of four with no plus one, and steps up through three tiers', () => {
    const random = seeded(5);
    for (let i = 0; i < 200; i++) {
      const easy = duelQuestion('add10', 0, random);
      expect(easy.answer).toBeGreaterThanOrEqual(4);
      expect(easy.text.split(' ')).not.toContain('1');
    }
    const biggest = (skill: DuelSkill, tier: Tier) =>
      Math.max(...Array.from({ length: 200 }, () => duelQuestion(skill, tier, random).answer));
    expect(biggest('add10', 0)).toBeLessThan(biggest('add10', 1));
    expect(biggest('times', 0)).toBeLessThan(biggest('times', 2));
    expect(biggest('doubles', 0)).toBeLessThan(biggest('doubles', 2));
  });

  it('offers the slips children really make', () => {
    const random = seeded(17);
    const seen = (
      skill: DuelSkill,
      tier: Tier,
      slip: (q: { text: string; answer: number }) => number,
    ) => {
      let count = 0;
      for (let i = 0; i < 200; i++) {
        const q = duelQuestion(skill, tier, random);
        if (q.choices.includes(slip(q))) count++;
      }
      return count / 200;
    };
    // 7 + ? = 12: adding everything gives 19.
    expect(
      seen('missing', 1, (q) => {
        const [a, , , , sum] = q.text.split(' ');
        return Number(sum) + Number(a === '?' ? q.text.split(' ')[2] : a);
      }),
    ).toBeGreaterThan(0.4);
    // 5 × 7: the next answer in the row.
    expect(
      seen('times', 1, (q) => {
        const [a, , b] = q.text.split(' ').map(Number);
        const row = [5, 2, 10].includes(a) ? a : b;
        return q.answer + row;
      }) +
        seen('times', 1, (q) => {
          const [a, , b] = q.text.split(' ').map(Number);
          const row = [5, 2, 10].includes(a) ? a : b;
          return q.answer - row;
        }),
    ).toBeGreaterThan(0.6);
  });

  it('brings a sum back with its choices in a new order', () => {
    const question = duelQuestion('times', 1, seeded(2));
    const again = reshuffled(question, seeded(3));
    expect(again.text).toBe(question.text);
    expect([...again.choices].sort((a, b) => a - b)).toEqual(
      [...question.choices].sort((a, b) => a - b),
    );
    expect(again.choices).not.toEqual(question.choices);
  });

  it('adds the question mark only where nothing is hidden', () => {
    expect(shownSum('3 + 4')).toBe('3 + 4 = ?');
    expect(shownSum('7 + ? = 12')).toBe('7 + ? = 12');
  });
});

describe('dragon duels', () => {
  it('lines up eight sprites and finishes with the toughest, a boss', () => {
    expect(SPRITES.map((sprite) => sprite.stage)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    const boss = SPRITES.at(-1)!;
    expect(boss.boss).toBe(true);
    expect(boss.tier).toBe(1);
    for (const sprite of SPRITES.slice(0, -1)) expect(boss.energy).toBeGreaterThan(sprite.energy);
    expect(duelSprite('dragon-duel-3')!.id).toBe('bramble');
    expect(duelSprite('dragon-duel-9')).toBeUndefined();
    expect(duelLevels.map((level) => level.id)).toContain('dragon-duel-8');
    expect(duelLevels.every((level) => level.group)).toBe(true);
  });

  it('gives every element a sprite with that weak spot', () => {
    const weak = new Set(SPRITES.map((sprite) => sprite.weakTo));
    expect([...weak].sort()).toEqual(['cloud', 'fire', 'leaf', 'rainbow', 'star', 'water']);
  });

  it('hits for two on a first try, one after a miss, more when quick, on the weak spot or powered', () => {
    expect(damageFor(true, false, false)).toEqual({
      damage: 2,
      critical: false,
      weakSpot: false,
      power: false,
    });
    expect(damageFor(true, true, false)).toMatchObject({ damage: 3, critical: true });
    expect(damageFor(true, false, true).damage).toBe(3);
    expect(damageFor(true, true, true).damage).toBe(4);
    expect(damageFor(true, true, true, true)).toMatchObject({ damage: 5, power: true });
    expect(damageFor(false, true, false)).toMatchObject({ damage: 1, critical: false });
    expect(damageFor(false, false, true, true)).toMatchObject({ damage: 2, power: false });
  });

  it('knocks the sprite out with right answers, a power hit every third, and fresh sums', () => {
    const random = seeded();
    let duel = startDuel(pebble, 'fire', random);
    let turns = 0;
    while (duel.phase === 'fighting') {
      const before = duel;
      duel = answer(duel, duel.question.answer, 20, 'off', random);
      const power = (turns + 1) % POWER_STREAK === 0;
      expect(duel.lastHit!.power).toBe(power);
      expect(duel.energy).toBe(Math.max(0, before.energy - (power ? 3 : 2)));
      expect(duel.hits).toBe(before.hits + 1);
      if (duel.phase === 'fighting') expect(duel.question.key).not.toBe(before.question.key);
      turns++;
    }
    expect(duel.phase).toBe('won');
    expect(duel.lastHit!.ko).toBe(true);
    expect(duelStars(duel)).toBe(3);
  });

  it('steps the sums up after quick first tries and down after a slip or a zap', () => {
    const random = seeded(4);
    let duel = startDuel(pebble, 'fire', random);
    expect(duel.tier).toBe(0);
    duel = answer(duel, duel.question.answer, 1, 'off', random);
    expect(duel.tier).toBe(0);
    duel = answer(duel, duel.question.answer, 1, 'off', random);
    expect(duel.tier).toBe(1);
    expect(duel.question.tier).toBe(1);
    // Slow first tries neither climb nor drop.
    duel = answer(duel, duel.question.answer, 30, 'off', random);
    expect(duel.tier).toBe(1);
    duel = answer(duel, wrong(duel), 1, 'off', random);
    expect(duel.tier).toBe(0);
    expect(duel.streak).toBe(0);
    let climbed = duel;
    for (let i = 0; i < 8; i++)
      climbed = answer(climbed, climbed.question.answer, 1, 'normal', random);
    expect(climbed.tier).toBe(2);
    expect(charge(climbed, 100, 'normal').tier).toBe(1);
  });

  it('brings a missed sum back once, a couple of sums later', () => {
    const random = seeded(9);
    let duel = startDuel(SPRITES[5], 'fire', random);
    const missed = duel.question;
    duel = answer(duel, wrong(duel), 20, 'off', random);
    duel = answer(duel, wrong(duel, 1), 20, 'off', random);
    expect(duel.comebacks).toHaveLength(1);
    duel = answer(duel, duel.question.answer, 20, 'off', random);
    const asked = [duel.question.key];
    for (let i = 0; i < COMEBACK_AFTER + 2; i++) {
      duel = answer(duel, duel.question.answer, 20, 'off', random);
      asked.push(duel.question.key);
    }
    expect(asked.filter((key) => key === missed.key)).toHaveLength(1);
    expect(asked.indexOf(missed.key)).toBe(COMEBACK_AFTER);
    expect(duel.comebacks).toHaveLength(0);
  });

  it('asks a tricky sum from another game once, if this sprite asks such sums', () => {
    for (let seed = 1; seed <= 15; seed++) {
      const random = seeded(seed * 7);
      let duel = startDuel(SPRITES[5], 'fire', random, false, ['5×8', '13−6']);
      const asked = [];
      while (duel.phase === 'fighting') {
        asked.push(factKey(duel.question.text));
        duel = answer(duel, duel.question.answer, 1, 'off', random);
      }
      expect(asked).toContain('5×8');
      expect(asked).not.toContain('13−6');
      expect(asked.length).toBeGreaterThan(6);
    }
  });

  it('puts the boss into a storm at half energy: harder sums and a faster charge', () => {
    const boss = SPRITES.at(-1)!;
    let duel = startDuel(boss, 'fire', seeded(6));
    while (duel.energy > boss.energy / 2) duel = answer(duel, duel.question.answer, 30, 'off');
    expect(duel.storm).toBe(true);
    expect(duel.tier).toBe(2);
    expect(chargeSeconds('normal', boss, true)!).toBeLessThan(chargeSeconds('normal', boss)!);
    expect(startDuel(pebble, 'fire').storm).toBe(false);
  });

  it('counts a quick first try as a critical hit and a weak spot as extra', () => {
    let duel = startDuel(pebble, 'water', seeded());
    duel = answer(duel, duel.question.answer, 2, 'normal');
    expect(duel.lastHit).toEqual({
      damage: 4,
      critical: true,
      weakSpot: true,
      power: false,
      ko: false,
    });
    expect(duel.criticals).toBe(1);
    // Harder sprites give more time for a critical.
    let moth = startDuel(SPRITES[5], 'fire', seeded());
    moth = answer(moth, moth.question.answer, 8, 'normal');
    expect(moth.lastHit!.critical).toBe(true);
  });

  it('strikes a wrong choice out and keeps the sum; the sprite giggles', () => {
    const duel = startDuel(pebble, 'fire', seeded());
    const missed = answer(duel, wrong(duel), 1, 'off');
    expect(missed.question).toBe(duel.question);
    expect(missed.struck).toEqual([wrong(duel)]);
    expect(missed.giggles).toBe(1);
    expect(missed.mistakes).toBe(1);
    expect(missed.charge).toBe(0);
    expect(answer(missed, wrong(duel), 1, 'off')).toBe(missed);
    const again = answer(missed, wrong(duel, 1), 1, 'off');
    expect(again.mistakes).toBe(1);
    expect(again.tally).toEqual({ correct: 0, mistakes: 1 });
    const right = answer(again, duel.question.answer, 1, 'off');
    expect(right.lastHit).toMatchObject({ damage: 1, critical: false, weakSpot: false });
    expect(right.tally).toEqual({ correct: 0, mistakes: 1 });
    const next = answer(right, right.question.answer, 1, 'off');
    expect(next.tally).toEqual({ correct: 1, mistakes: 1 });
  });

  it('counts a missed sum once for the play history, however its comeback goes', () => {
    for (const missAgain of [false, true]) {
      const random = seeded();
      const boss = SPRITES[SPRITES.length - 1];
      let duel = startDuel(boss, 'fire', random);
      const missed = duel.question.key;
      duel = answer(duel, wrong(duel), 1, 'off', random);
      duel = answer(duel, duel.question.answer, 60, 'off', random);
      let fresh = 0;
      while (!duel.isBack) {
        fresh++;
        duel = answer(duel, duel.question.answer, 60, 'off', random);
      }
      expect(duel.question.key).toBe(missed);
      if (missAgain) duel = answer(duel, wrong(duel), 1, 'off', random);
      duel = answer(duel, duel.question.answer, 60, 'off', random);
      expect(duel.tally).toEqual({ correct: fresh, mistakes: 1 });
    }
  });

  it('charges while the child thinks and zaps a heart at full charge', () => {
    let duel = startDuel(pebble, 'fire', seeded());
    const full = chargeSeconds('normal', pebble)!;
    duel = charge(duel, full / 2, 'normal');
    expect(duel.charge).toBeCloseTo(0.5);
    duel = charge(duel, full / 2, 'normal');
    expect(duel.hearts).toBe(HEARTS - 1);
    expect(duel.zaps).toBe(1);
    expect(duel.charge).toBe(0);
    expect(charge(duel, 100, 'off')).toBe(duel);
  });

  it('lets the sprite win back a little energy with a zap', () => {
    let duel = startDuel(pebble, 'fire', seeded());
    duel = answer(duel, duel.question.answer, 20, 'normal');
    const hurt = duel.energy;
    duel = charge(duel, 100, 'normal');
    expect(duel.energy).toBe(Math.min(pebble.energy, hurt + ZAP_HEAL));
    expect(charge(startDuel(pebble, 'fire'), 100, 'normal').energy).toBe(pebble.energy);
  });

  it('feeds the charge on a wrong answer only when the sprite charges', () => {
    const duel = startDuel(pebble, 'fire', seeded());
    expect(answer(duel, wrong(duel), 1, 'fast').charge).toBeCloseTo(WRONG_CHARGE);
    let zapped = duel;
    for (let i = 0; i < 3; i++) zapped = answer(zapped, wrong(zapped, i), 1, 'fast');
    expect(zapped.zaps).toBe(1);
    expect(zapped.hearts).toBe(HEARTS - 1);
  });

  it('sends the dragon for a nap after three zaps', () => {
    let duel = startDuel(pebble, 'fire', seeded());
    for (let i = 0; i < 3; i++) duel = charge(duel, 100, 'fast');
    expect(duel.phase).toBe('napping');
    expect(duel.hearts).toBe(0);
    expect(answer(duel, duel.question.answer, 1, 'fast')).toBe(duel);
    expect(duelStars(duel)).toBe(0);
  });

  it('gives fewer stars for lost hearts and slips', () => {
    const won = (hearts: number, mistakes: number) =>
      duelStars({ ...startDuel(pebble, 'fire', seeded()), phase: 'won', hearts, mistakes });
    expect(won(3, 0)).toBe(3);
    expect(won(3, 1)).toBe(3);
    expect(won(3, 2)).toBe(2);
    expect(won(2, 3)).toBe(2);
    expect(won(1, 0)).toBe(1);
    expect(won(3, 6)).toBe(1);
  });

  it('stretches the charge for harder sprites and reads saved paces safely', () => {
    expect(chargeSeconds('off', pebble)).toBeNull();
    expect(chargeSeconds('normal', SPRITES[5])!).toBeGreaterThan(chargeSeconds('normal', pebble)!);
    expect(chargeSeconds('fast', pebble)!).toBeLessThan(chargeSeconds('relaxed', pebble)!);
    expect(parseDuelPace('fast')).toBe('fast');
    expect(parseDuelPace('off')).toBe('off');
    expect(parseDuelPace('turbo')).toBe('relaxed');
    expect(parseDuelPace(null)).toBe('relaxed');
  });

  it('brings a sprite back tougher for a rematch: more energy, a step up and a storm', () => {
    const gusty = SPRITES[3];
    const plain = startDuel(gusty, 'fire', seeded());
    const rematch = startDuel(gusty, 'fire', seeded(), true);
    expect(plain).toMatchObject({ rematch: false, full: gusty.energy, energy: gusty.energy });
    expect(rematch.full).toBe(Math.round(gusty.energy * REMATCH_ENERGY));
    expect(rematch.energy).toBe(rematch.full);
    expect(rematch.tier).toBe(gusty.tier + 1);
    // Any sprite storms at half energy in a rematch, not only the boss.
    let duel = { ...rematch, energy: Math.floor(rematch.full / 2) + 2 };
    duel = answer(duel, duel.question.answer, 1, 'normal', seeded());
    expect(duel.storm).toBe(true);
    expect(answer({ ...plain, energy: 12 }, plain.question.answer, 1, 'normal').storm).toBe(false);
    // A zap heals the sprite up to its rematch energy, not past it.
    const zapped = charge({ ...rematch, energy: rematch.full - 1 }, 100, 'normal');
    expect(zapped.energy).toBe(rematch.full);
  });

  it('scores a won duel: the win, critical hits, hearts kept when it zaps, a rematch bonus', () => {
    const duel = startDuel(pebble, 'fire', seeded());
    expect(duelPoints(duel, true)).toBe(0);
    const won: Duel = { ...duel, phase: 'won', criticals: 4, hearts: 2 };
    expect(duelPoints(won, true)).toBe(POINTS.win + 4 * POINTS.critical + 2 * POINTS.heart);
    expect(duelPoints(won, false)).toBe(POINTS.win + 4 * POINTS.critical);
    expect(duelPoints({ ...won, rematch: true }, false)).toBe(
      POINTS.win + 4 * POINTS.critical + POINTS.rematch,
    );
  });
});
