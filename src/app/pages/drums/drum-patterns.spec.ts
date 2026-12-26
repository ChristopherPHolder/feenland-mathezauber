import { describe, expect, it } from 'vite-plus/test';
import {
  buildRound,
  choicesFor,
  drumStars,
  encoreSolo,
  greyedOut,
  Mushroom,
  ruleFor,
  ruleRun,
  seeded,
  traps,
  verseQuestions,
} from './drum-patterns';
import { drumStage, drumStages } from './drum-stages';

const mushroom = (value: number, seed = 7): Mushroom => ({
  value,
  given: false,
  fresh: false,
  step: 0,
  verse: 0,
  seed,
});

describe('mushroom drums patterns', () => {
  it('builds every level from many seeds, inside its range and with steady steps', () => {
    for (const stage of drumStages) {
      for (let seed = 1; seed <= 40; seed++) {
        const round = buildRound(stage, seeded(seed * 97 + stage.stage));
        expect(round[0].given).toBe(true);
        for (const [index, item] of round.entries()) {
          expect(item.value).toBeGreaterThanOrEqual(stage.min);
          expect(item.value).toBeLessThanOrEqual(stage.max);
          // The two songs of level 20 both start with a number of their own.
          if (item.step) expect(item.value - round[index - (item.from ?? 1)].value).toBe(item.step);
          else expect(item.given).toBe(true);
          // Every run opens on a mushroom the band plays.
          if (item.fresh) expect(item.given).toBe(true);
        }
        expect(new Set(round.map((item) => item.verse))).toEqual(new Set([0, 1, 2, 3]));
        const questions = verseQuestions(round);
        expect(questions).toBeGreaterThanOrEqual(20);
        expect(questions).toBeLessThanOrEqual(30);
      }
    }
  });

  it('offers the answer once among enough different numbers, in every language', () => {
    for (const stage of drumStages) {
      for (let seed = 1; seed <= 25; seed++) {
        const round = buildRound(stage, seeded(seed * 53 + stage.stage));
        for (const [index, item] of round.entries()) {
          if (item.given) continue;
          const previous = round[index - (item.from ?? 1)].value;
          for (const locale of ['en', 'de', 'fr'] as const) {
            const choices = choicesFor(item, previous, stage.choices, locale);
            expect(new Set(choices).size, `drums-${stage.stage} ${item.value}`).toBe(stage.choices);
            expect(choices).toContain(item.value);
          }
          // The help names no answer, and has words for every jump.
          const rule = ruleFor(previous, item.value, item);
          expect(ruleRun(rule, previous, item.value)).not.toContain(item.value);
        }
      }
    }
  });

  const verse = (id: string, at: number, seed: number) =>
    buildRound(drumStage(id)!, seeded(seed)).filter((item) => item.verse === at);

  it('turns the numbers round at an arrow sign, and offers the way on as a trap', () => {
    const there = verse('drums-13', 0, 1);
    expect(there.map((item) => item.value)).toEqual([0, 10, 20, 30, 40, 50, 40, 30, 20, 10, 0]);
    expect(there.findIndex((item) => item.turn)).toBe(5);
    expect(there.filter((item) => item.turn)).toHaveLength(1);
    expect(choicesFor(there[6], 50, 3, 'en')).toContain(60);
    expect(ruleFor(50, 40, there[6])).toBe('turn');
    expect(ruleFor(40, 30, there[7])).toBe('tensBack');
    for (let seed = 1; seed < 20; seed++)
      expect(verse('drums-13', 2, seed).filter((item) => item.turn).length).toBeGreaterThan(1);
  });

  it('closes every gap from both sides', () => {
    for (let seed = 1; seed < 20; seed++) {
      for (const at of [0, 1, 2]) {
        const run = verse('drums-14', at, seed);
        expect(run.filter((item) => !item.given)).toHaveLength(8);
        expect(run.at(-1)!.given).toBe(true);
      }
      const middle = verse('drums-14', 2, seed);
      expect(middle.slice(0, 3).map((item) => item.given)).toEqual([true, false, true]);
    }
    const gap = verse('drums-14', 0, 1);
    // 20 already shows behind the gap, so it is not offered for the 15 in front of it.
    expect(gap.slice(2, 5).map((item) => item.value)).toEqual([10, 15, 20]);
    expect(choicesFor(gap[3], 10, 3, 'en')).not.toContain(20);
  });

  it('asks across the hundred, with the mistakes that belong there', () => {
    for (let seed = 1; seed < 20; seed++)
      for (const at of [0, 1])
        expect(verse('drums-15', at, seed).some((item) => item.value > 100 && !item.given)).toBe(
          true,
        );
    expect(traps(100, 110, 'en')).toContain(200);
    expect(traps(100, 105, 'en')).toContain(150);
    expect(traps(124, 134, 'de')[0]).toBe(143);
    expect(ruleFor(100, 110)).toBe('pastHundred');
    expect(ruleFor(99, 101)).toBe('hundred');
    // Its card shows 100, so 100 itself gets the card of a new ten.
    expect(ruleFor(95, 100)).toBe('newTen');
  });

  it('lets a big and a little jump take turns', () => {
    const run = verse('drums-16', 0, 4);
    expect(run.slice(1, 7).map((item) => item.step)).toEqual([10, 1, 10, 1, 10, 1]);
    // The size and colour of the drum belong to the jump that leads there.
    expect(run.slice(1, 5).map((item) => item.tone)).toEqual([0, 1, 0, 1]);
    expect(choicesFor(run[3], run[2].value, 4, 'en')).toContain(run[2].value + 1);
    expect(ruleFor(run[2].value, run[3].value, run[3])).toBe('cycle');
    const down = verse('drums-16', 1, 4);
    expect(ruleFor(down[2].value, down[3].value, down[3])).toBe('cycleDown');
    expect(ruleFor(down[3].value, down[4].value, down[4])).toBe('cycleDown');
    const back = verse('drums-16', 2, 4);
    expect(ruleFor(back[3].value, back[4].value, back[4])).toBe('cycleBack');
  });

  it('makes the mistakes with hundreds that are made with tens', () => {
    expect(traps(300, 400, 'de').slice(0, 3)).toEqual([310, 500, 300]);
    for (let seed = 1; seed < 20; seed++)
      for (const item of buildRound(drumStage('drums-18')!, seeded(seed)))
        expect(item.value % 10).toBe(0);
    expect(ruleFor(300, 400)).toBe('hundreds');
    expect(ruleFor(27, 36)).toBe('nines');
    expect(traps(27, 36, 'en')[0]).toBe(37);
  });

  it('makes the jumps grow, and shrink down to one', () => {
    expect(verse('drums-19', 0, 1).map((item) => item.value)).toEqual([
      1, 2, 4, 7, 11, 16, 22, 29, 37, 46, 56, 67,
    ]);
    const shrinking = verse('drums-19', 2, 3).map((item) => item.step);
    expect(shrinking).toEqual([0, -10, -9, -8, -7, -6, -5, -4, -3, -2, -1]);
    // A jump of seven is no step to count a whole solo in.
    expect(encoreSolo(drumStage('drums-19')!, 22, 29, 5)).toBeNull();
    expect(encoreSolo(drumStage('drums-19')!, 11, 16, 5)).not.toBeNull();
  });

  it('keeps two songs going, and offers the next number of the other one', () => {
    const run = verse('drums-20', 0, 1);
    expect(run.slice(0, 8).map((item) => item.value)).toEqual([10, 1, 20, 2, 30, 3, 40, 4]);
    expect(run.slice(0, 4).map((item) => item.given)).toEqual([true, true, true, true]);
    expect(choicesFor(run[4], 20, 4, 'en')).toContain(3);
    expect(ruleFor(20, 30, run[4])).toBe('lanes');
  });

  it('starts level 4 off the tens and keeps the ones digit', () => {
    const round = buildRound(drumStage('drums-4')!, seeded(3));
    const first = round.filter((item) => item.verse === 0);
    expect(first[0].value % 10).not.toBe(0);
    expect(new Set(first.map((item) => item.value % 10)).size).toBe(1);
  });

  it('sends level 12 past 100 in tens or fives', () => {
    for (let seed = 1; seed < 20; seed++) {
      const round = buildRound(drumStage('drums-12')!, seeded(seed));
      expect(round.some((item) => item.verse === 0 && item.value > 100)).toBe(true);
    }
  });

  it('asks for the number before in every fourth call', () => {
    const round = buildRound(drumStage('drums-2')!, seeded(5));
    const calls = round.filter((item) => item.verse === 2 && !item.given);
    expect(calls).toHaveLength(8);
    expect(calls.map((item) => !!item.before)).toEqual([
      false,
      false,
      false,
      true,
      false,
      false,
      false,
      true,
    ]);
  });

  it('offers the answer with the traps children fall into', () => {
    expect(traps(37, 47, 'en').slice(0, 2)).toEqual([38, 57]);
    expect(traps(28, 30, 'en')[0]).toBe(20);
    expect(traps(31, 29, 'en')[0]).toBe(39);
    expect(traps(17, 27, 'de')[0]).toBe(72);
    expect(traps(67, 77, 'fr')[0]).toBe(67);
    const choices = choicesFor(mushroom(47), 37, 4, 'de');
    expect(choices).toContain(47);
    expect(choices).toContain(74);
    expect(new Set(choices).size).toBe(4);
  });

  it('keeps every button positive and different, in a stable order', () => {
    for (const [previous, value] of [
      [0, 10],
      [1, 0],
      [3, 1],
      [10, 0],
      [100, 110],
    ]) {
      const choices = choicesFor(mushroom(value), previous, 4, 'en');
      expect(choices.every((choice) => choice >= 0)).toBe(true);
      expect(new Set(choices).size).toBe(4);
      expect(choicesFor(mushroom(value), previous, 4, 'en')).toEqual(choices);
    }
  });

  it('picks a rule card for the ten crossing first, told with other numbers', () => {
    expect(ruleFor(28, 30)).toBe('newTen');
    expect(ruleFor(30, 29)).toBe('backTen');
    expect(ruleFor(37, 47)).toBe('tens');
    expect(ruleFor(23, 25)).toBe('odd');
    expect(ruleRun('tens', 4, 14)).not.toContain(14);
    expect(ruleRun('newTen', 28, 30)).not.toContain(30);
    expect(ruleRun('tens', 14, 24)).not.toContain(24);
  });

  it('greys out one wrong button per miss after the second, always leaving two', () => {
    const choices = [10, 20, 30, 40];
    expect(greyedOut(choices, 30, 2, 1)).toEqual([]);
    expect(greyedOut(choices, 30, 3, 1)).toHaveLength(1);
    expect(greyedOut(choices, 30, 9, 1)).toHaveLength(2);
    expect(greyedOut(choices, 30, 9, 1)).not.toContain(30);
  });

  it('gives three stars for 32 of 36 first tries, two for 24', () => {
    expect(drumStars(32, 36)).toBe(3);
    expect(drumStars(31, 36)).toBe(2);
    expect(drumStars(24, 36)).toBe(2);
    expect(drumStars(23, 36)).toBe(1);
    expect(drumStars(27, 30)).toBe(3);
  });

  it('builds an encore solo through the missed step, inside the range', () => {
    const twos = drumStage('drums-3')!;
    const solo = encoreSolo(twos, 28, 30, 5)!;
    expect(solo.map((m) => m.value)).toEqual([24, 26, 28, 30, 32]);
    expect(solo.map((m) => m.given)).toEqual([true, false, false, false, false]);
    expect(solo.every((m) => m.verse === 3)).toBe(true);
    // Near the end of the range the missed drum moves earlier in the run.
    const back = drumStage('drums-9')!;
    expect(encoreSolo(back, 2, 1, 5)!.map((m) => m.value)).toEqual([4, 3, 2, 1, 0]);
    expect(encoreSolo(back, 1, 0, 5)!.map((m) => m.value)).toEqual([4, 3, 2, 1, 0]);
    expect(encoreSolo(twos, 30, 30, 5)).toBeNull();
  });
});
