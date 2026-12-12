import {
  CHOICES,
  cupTracks,
  HeatNumber,
  heatNumbers,
  heats,
  PAR_PER_UNIT,
  raceCups,
  raceLevelEntries,
  raceQuestion,
  raceStage,
  RaceSkill,
  raceSumText,
  RaceStage,
  stageFor,
  raceTracks,
  trackAfter,
  trackPosition,
} from './race-questions';
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}
/** Works the sum out; a missing-number question is solved for its question mark. */
function evaluate(text: string): number {
  const half = /^half of (\d+)$/.exec(text);
  if (half) return Number(half[1]) / 2;
  const apply = (left: number, op: string, right: number) =>
    op === '+'
      ? left + right
      : op === '−'
        ? left - right
        : op === '÷'
          ? left / right
          : left * right;
  const [lhs, rhs] = text.split(' = ');
  const [a, op, b] = lhs.split(' ');
  if (rhs === undefined) return apply(Number(a), op, Number(b));
  const result = Number(rhs);
  const known = Number(a === '?' ? b : a);
  if (op === '+') return result - known;
  if (op === '×') return result / known;
  // a − ? = result
  return Number(a) - result;
}
describe('race questions', () => {
  it('lists twenty-two open races in five cups, easiest first, with stable ids', () => {
    expect(raceLevelEntries.map((level) => level.id)).toEqual(
      [16, 1, 2, 3, 4, 20, 17, 5, 6, 7, 8, 21, 9, 18, 10, 11, 19, 22, 12, 13, 14, 15].map(
        (n) => `unicorn-race-${n}`,
      ),
    );
    expect(raceStage('unicorn-race-7')?.skill).toBe('easyTimes');
    expect(raceStage('unicorn-race-16')?.skill).toBe('bonds10');
    expect(raceStage('unicorn-race-20')?.skill).toBe('halves');
    expect(raceStage('unicorn-race-21')?.skill).toBe('shareEasy');
    expect(raceStage('unicorn-race-22')?.skill).toBe('shareHard');
    expect(raceStage('unicorn-race-23')).toBeUndefined();
    expect(raceStage('crocodile-1')).toBeUndefined();
    expect(raceCups.map((cup) => cupTracks(cup).length)).toEqual([4, 5, 5, 5, 3]);
    // Cups stay in order: every track of a cup comes before the next cup's tracks.
    expect(raceTracks.map((track) => raceCups.indexOf(track.cup))).toEqual(
      raceTracks.map((track) => raceCups.indexOf(track.cup)).sort((a, b) => a - b),
    );
    expect(trackPosition(16)).toBe(1);
    expect(trackAfter(16)).toBe(1);
    expect(trackAfter(4)).toBe(20);
    expect(trackAfter(8)).toBe(21);
    expect(trackAfter(19)).toBe(22);
    expect(trackAfter(22)).toBe(12);
    expect(trackPosition(20)).toBe(6);
    expect(trackAfter(15)).toBeUndefined();
    // Every track runs six heats: two chases, one shadow run and three races, the last a final.
    expect(heats.map((heat) => heat.mode)).toEqual([
      'race',
      'chase',
      'shadow',
      'race',
      'chase',
      'race',
    ]);
    expect(heats[5].final).toBe(true);
    // Later tracks are longer, so a race grows with the child.
    expect(raceTracks.at(-1)!.length).toBeGreaterThan(raceTracks[0].length);
  });
  it.each<[RaceSkill, (answer: number, text: string) => boolean]>([
    ['bonds10', (answer, text) => answer >= 1 && answer <= 9 && text.endsWith('= 10')],
    ['plus10', (answer, text) => answer <= 10 && text.includes('+')],
    ['crossTen', (answer) => answer >= 2 && answer <= 18],
    ['times6789', (answer, text) => answer <= 100 && text.includes('×')],
    ['twoDigitCarry', (answer) => answer >= 10 && answer <= 99],
    ['minus10', (answer, text) => answer >= 1 && answer <= 9 && text.includes('−')],
    ['plusMinus20', (answer) => answer >= 1 && answer <= 20],
    ['doubles', (answer, text) => answer <= 20 && text.includes('+')],
    ['plusMinus100', (answer) => answer >= 1 && answer <= 100],
    ['twoDigit', (answer) => answer >= 1 && answer <= 99],
    ['easyTimes', (answer, text) => answer <= 30 && text.includes('×')],
    ['times34', (answer, text) => answer <= 30 && text.includes('×')],
    ['missingFactor', (answer, text) => answer >= 2 && answer <= 10 && text.includes('?')],
    ['missingAddend', (answer, text) => answer >= 1 && answer <= 80 && text.includes('?')],
    ['hardTimes', (answer, text) => answer >= 3 && answer <= 81 && text.includes('×')],
    ['mixed', (answer) => answer >= 1 && answer <= 100],
    ['halves', (answer, text) => answer >= 2 && answer <= 50 && text.startsWith('half of ')],
    ['shareEasy', (answer, text) => answer >= 2 && answer <= 10 && text.includes('÷')],
    ['shareHard', (answer, text) => answer >= 2 && answer <= 10 && text.includes('÷')],
    ['bigTimes', (answer, text) => answer >= 2 && answer <= 100 && text.includes('×')],
    ['bigMix', (answer) => answer >= 1 && answer <= 99],
    ['grandMix', (answer) => answer >= 1 && answer <= 100],
  ])('keeps %s questions in range with four distinct choices', (skill, inRange) => {
    const random = seeded(7);
    for (let n = 0; n < 200; n++) {
      const question = raceQuestion(skill, random);
      expect(evaluate(question.text)).toBe(question.answer);
      expect(inRange(question.answer, question.text), question.text).toBe(true);
      expect(question.choices).toHaveLength(CHOICES);
      expect(new Set(question.choices).size).toBe(CHOICES);
      expect(question.choices).toContain(question.answer);
      expect(question.choices.every((choice) => choice >= 0)).toBe(true);
    }
  });
  it('takes the castle hard tables to 9 × 9, with hidden factors and neighbouring choices', () => {
    const random = seeded(11);
    const hard = Array.from({ length: 300 }, () => raceQuestion('hardTimes', random));
    // Past the old cap of 30, which sat below the star cup's 6 to 9 rows.
    expect(hard.filter((question) => question.answer > 30).length).toBeGreaterThan(100);
    const hidden = hard.filter((question) => question.text.includes('?'));
    expect(hidden.length).toBeGreaterThan(60);
    for (const question of hidden) {
      expect(question.answer).toBeGreaterThanOrEqual(3);
      expect(question.answer).toBeLessThanOrEqual(9);
      // A hidden factor's wrong choices are its neighbours, never a ten away.
      for (const choice of question.choices)
        expect(Math.abs(choice - question.answer)).toBeLessThanOrEqual(3);
    }
  });
  it('keeps the later cups inside the 60 to 90 second target with shorter tracks', () => {
    // Later cups have slower sums, so their tracks are shorter than the sky cup's.
    const sky = Math.max(...cupTracks('sky').map((track) => track.length));
    for (const cup of ['star', 'castle', 'rainbow'] as const)
      for (const track of cupTracks(cup)) expect(track.length).toBeLessThanOrEqual(sky);
  });
  it('makes the rainbow cup the top of the race: big tables, carrying and filling up to a ten', () => {
    expect(cupTracks('rainbow').map((track) => track.skill)).toEqual([
      'bigTimes',
      'bigMix',
      'grandMix',
    ]);
    const random = seeded(21);
    const big = Array.from({ length: 300 }, () => raceQuestion('bigTimes', random));
    // Products past the castle's 30, from the 6 to 9 rows, and some with a factor hidden.
    expect(big.filter((question) => question.answer > 30).length).toBeGreaterThan(100);
    expect(big.some((question) => question.text.includes('?'))).toBe(true);
    const mix = Array.from({ length: 300 }, () => raceQuestion('bigMix', random).text);
    const fills = mix.filter((text) => text.includes('?'));
    expect(fills.length).toBeGreaterThan(50);
    for (const text of fills) {
      const [a, , , , total] = text.split(' ');
      expect(Number(total) % 10, text).toBe(0);
      expect(Number(a) % 10, text).not.toBe(0);
    }
    const grand = Array.from({ length: 300 }, () => raceQuestion('grandMix', random).text);
    for (const sign of ['×', '÷', '+', '?'])
      expect(grand.some((text) => text.includes(sign))).toBe(true);
  });
  it('keeps easy times tables in the 2, 5 and 10 rows', () => {
    const random = seeded(3);
    for (let n = 0; n < 100; n++) {
      const [a, , b] = raceQuestion('easyTimes', random).text.split(' ');
      expect([a, b].some((factor) => ['2', '5', '10'].includes(factor))).toBe(true);
    }
  });
  it('keeps hard times tables out of the easy rows and two-digit sums free of carrying', () => {
    const random = seeded(5);
    for (let n = 0; n < 100; n++) {
      const [a, , b] = raceQuestion('hardTimes', random).text.split(' ');
      expect([a, b].includes('2') || [a, b].includes('5') || [a, b].includes('10')).toBe(false);
      const [left, op, right] = raceQuestion('twoDigit', random).text.split(' ');
      const [tensA, onesA] = [Math.floor(Number(left) / 10), Number(left) % 10];
      const [tensB, onesB] = [Math.floor(Number(right) / 10), Number(right) % 10];
      if (op === '+') expect(onesA + onesB).toBeLessThan(10);
      else {
        expect(onesA).toBeGreaterThan(onesB);
        expect(tensA).toBeGreaterThan(tensB);
      }
    }
  });
  it('makes every crossing question cross a ten', () => {
    const random = seeded(9);
    for (let n = 0; n < 200; n++) {
      for (const skill of ['crossTen', 'twoDigitCarry'] as const) {
        const [left, op, right] = raceQuestion(skill, random).text.split(' ');
        const [a, b] = [Number(left), Number(right)];
        if (op === '+') expect((a % 10) + (b % 10)).toBeGreaterThanOrEqual(10);
        else expect(a % 10).toBeLessThan(b % 10);
      }
      const [a, , b] = raceQuestion('times6789', random).text.split(' ');
      expect(['6', '7', '8', '9'].includes(a!) || ['6', '7', '8', '9'].includes(b!)).toBe(true);
    }
  });
  it('only shares exactly: whole answers, the right divisors, dividends up to 100', () => {
    const random = seeded(13);
    for (let n = 0; n < 200; n++) {
      for (const [skill, divisors] of [
        ['shareEasy', [2, 5, 10]],
        ['shareHard', [3, 4, 5, 6, 7, 8, 9]],
      ] as const) {
        const { text, answer } = raceQuestion(skill, random);
        const [dividend, , divisor] = text.split(' ').map(Number);
        expect(divisors).toContain(divisor);
        expect(dividend).toBeLessThanOrEqual(100);
        expect(dividend % divisor).toBe(0);
        expect(Number.isInteger(answer)).toBe(true);
      }
    }
  });
  it('halves only even numbers up to 100, from doubles to whole tens', () => {
    const random = seeded(17);
    const seen = new Set<number>();
    for (let n = 0; n < 300; n++) {
      const { text, answer } = raceQuestion('halves', random);
      const whole = Number(text.replace('half of ', ''));
      expect(whole % 2).toBe(0);
      expect(whole).toBeLessThanOrEqual(100);
      expect(answer * 2).toBe(whole);
      seen.add(whole);
    }
    // Small doubles undone, whole tens and two-digit halves all turn up.
    expect([...seen].some((whole) => whole <= 20)).toBe(true);
    expect([...seen].some((whole) => whole % 10 === 0 && whole > 20)).toBe(true);
    expect([...seen].some((whole) => whole % 10 !== 0 && whole > 20)).toBe(true);
  });
  it('shows halves in the child’s language and leaves other sums alone', () => {
    const halfOf = (n: string) => `die Hälfte von ${n}`;
    expect(raceSumText('half of 18', halfOf)).toBe('die Hälfte von 18');
    expect(raceSumText('35 ÷ 5', halfOf)).toBe('35 ÷ 5');
    expect(raceSumText('35 ÷ 5', halfOf, ':')).toBe('35 : 5');
  });
  it('offers near misses for sharing, never the answer twice', () => {
    const random = seeded(19);
    for (let n = 0; n < 200; n++) {
      const { answer, choices } = raceQuestion('shareHard', random);
      expect(choices.every((choice) => choice >= 1 && Math.abs(choice - answer) <= 3)).toBe(true);
    }
  });
  it('eases the rivals and the shadow on the slow sharing and hard-table tracks only', () => {
    const sharing = raceTracks.find((track) => track.skill === 'shareHard')!;
    const tables = raceTracks.find((track) => track.skill === 'hardTimes')!;
    const carrying = raceTracks.find((track) => track.skill === 'twoDigitCarry')!;
    const [ease, plain] = [stageFor(sharing, 4), stageFor(carrying, 4)];
    expect(ease.rivals).toBeCloseTo(plain.rivals * 0.9);
    // A slower par per unit: the shadow gives the slower maths more time.
    const perUnit = (stage: RaceStage) => stage.parMs! / stage.length;
    expect(perUnit(stageFor(sharing, 3))).toBeGreaterThan(perUnit(stageFor(carrying, 3)));
    expect(raceTracks.filter((track) => track.ease !== undefined)).toEqual([tables, sharing]);
  });
  it('avoids asking the same question twice in a row', () => {
    const random = seeded(11);
    let previous = raceQuestion('plus10', random).text;
    for (let n = 0; n < 60; n++) {
      const next = raceQuestion('plus10', random, previous).text;
      expect(next).not.toBe(previous);
      previous = next;
    }
  });
  it('leaves out every sum it is told to avoid, like missed ones waiting to come back', () => {
    const random = seeded(5);
    const waiting = ['4 + 4', '3 + 5', '2 + 6'];
    for (let n = 0; n < 200; n++) {
      expect(waiting).not.toContain(raceQuestion('plus10', random, waiting).text);
    }
  });
  it('gives every heat a par, the shadow run its old one, and allows for the run-up', () => {
    for (const track of raceTracks) {
      const middle = stageFor(track, 3);
      expect(middle.parMs).toBe(
        Math.round((middle.length * PAR_PER_UNIT[track.cup]) / (track.ease ?? 1)) * 1000,
      );
      const pars = heatNumbers.map((heat) => stageFor(track, heat).parMs);
      for (let index = 1; index < pars.length; index++)
        expect(pars[index]).toBeGreaterThan(pars[index - 1]!);
      // A short warm-up is slower per unit than a long final: the trot at the start costs the same.
      const perUnit = (heat: HeatNumber) =>
        stageFor(track, heat).parMs / stageFor(track, heat).length;
      expect(perUnit(1)).toBeGreaterThan(perUnit(3));
      expect(perUnit(6)).toBeLessThan(perUnit(3));
    }
  });
  describe('stretch sums', () => {
    /** A sum's shape: its numbers blanked out, so `7 + ? = 15` is `N + ? = N`. */
    const shape = (text: string) => text.replace(/\d+/g, 'N');
    const numbers = (text: string) => (text.match(/\d+/g) ?? []).map(Number);
    const sample = (skill: RaceSkill, stretch: boolean, n = 400) => {
      const random = seeded(skill.length * 31 + (stretch ? 7 : 0));
      return Array.from({ length: n }, () => raceQuestion(skill, random, undefined, stretch));
    };
    const skills = [...new Set(raceTracks.map((track) => track.skill))];
    it('exist for all twenty-two skills and never bring in a new kind of sum', () => {
      expect(skills).toHaveLength(22);
      for (const skill of skills) {
        const plain = new Set(sample(skill, false, 1500).map((question) => shape(question.text)));
        for (const question of sample(skill, true)) {
          expect(plain, `${skill}: ${question.text}`).toContain(shape(question.text));
          expect(question.answer, question.text).toBeGreaterThanOrEqual(1);
          expect(question.answer, question.text).toBeLessThanOrEqual(100);
          expect(Math.max(...numbers(question.text)), question.text).toBeLessThanOrEqual(100);
          expect(question.choices).toHaveLength(4);
          expect(new Set(question.choices).size).toBe(4);
          expect(question.choices).toContain(question.answer);
        }
      }
    });
    it('are right: the answer solves the sum', () => {
      for (const skill of skills)
        for (const { text, answer } of sample(skill, true, 200))
          expect(answer, text).toBe(evaluate(text));
    });
    it('ask the harder end of each skill', () => {
      const all = (skill: RaceSkill, holds: (text: string, answer: number) => boolean) => {
        for (const { text, answer } of sample(skill, true))
          expect(holds(text, answer), text).toBe(true);
      };
      all('bonds10', (_, answer) => answer >= 6);
      all('plus10', (text, answer) => answer >= 7 && Math.min(...numbers(text)) >= 3);
      all(
        'minus10',
        (text, answer) => numbers(text)[0]! >= 7 && numbers(text)[1]! >= 3 && answer >= 2,
      );
      all(
        'plusMinus20',
        (text) => Math.max(...numbers(text)) <= 20 && Math.min(...numbers(text)) >= 4,
      );
      all('doubles', (text) => numbers(text).every((n) => n >= 5 && n <= 10));
      all('halves', (text) => Math.floor(numbers(text)[0]! / 10) % 2 === 1);
      all('crossTen', (text, answer) =>
        text.includes('+') ? answer >= 12 : numbers(text)[0]! >= 12,
      );
      // A one-digit step that crosses a ten.
      all('plusMinus100', (text, answer) => {
        const [a, b] = numbers(text) as [number, number];
        return b <= 9 && Math.floor(a / 10) !== Math.floor(answer / 10);
      });
      // Still no carrying or borrowing, but both numbers are at least 20.
      all('twoDigit', (text) => {
        const [a, b] = numbers(text) as [number, number];
        const carries = text.includes('+') ? (a % 10) + (b % 10) > 9 : a % 10 < b % 10;
        return !carries && a >= 20 && b >= 20;
      });
      // The top of their own rows, but never past the product limit of 30 their tracks keep.
      all(
        'easyTimes',
        (text, answer) =>
          numbers(text).some((n) => [2, 5, 10].includes(n)) && answer >= 18 && answer <= 30,
      );
      all(
        'times34',
        (text, answer) =>
          numbers(text).some((n) => n === 3 || n === 4) && answer >= 18 && answer <= 30,
      );
      all(
        'shareEasy',
        (text, answer) => [2, 5].includes(numbers(text)[1]!) && answer >= 6 && answer <= 9,
      );
      all('missingFactor', (text, answer) => answer >= 5 && numbers(text)[1]! <= 30);
      all('times6789', (text) => numbers(text).every((n) => n >= 6 && n <= 9));
      all(
        'missingAddend',
        (text, answer) =>
          answer >= 4 &&
          answer <= 9 &&
          Math.max(...numbers(text)) >= 11 &&
          Math.max(...numbers(text)) <= 18,
      );
      all('hardTimes', (text, answer) =>
        text.includes('?')
          ? answer >= 6 && answer <= 9
          : numbers(text).every((n) => n >= 6 && n <= 9),
      );
      all('bigTimes', (text, answer) =>
        text.includes('?')
          ? answer >= 6 && answer <= 9
          : numbers(text).every((n) => n >= 6 && n <= 9),
      );
      all('twoDigitCarry', (text) => {
        const [a, b] = numbers(text) as [number, number];
        return text.includes('+') ? a % 10 >= 6 && b % 10 >= 6 : b % 10 >= 6 && a % 10 < b % 10;
      });
      all('shareHard', (text, answer) => numbers(text)[1]! >= 6 && answer >= 6 && answer <= 9);
    });
    it('are only asked when a race asks for them', () => {
      // Every plain plus10 sum with a part under 3 would be ruled out as a stretch sum.
      const plain = sample('plus10', false).filter(({ text }) => Math.min(...numbers(text)) < 3);
      expect(plain.length).toBeGreaterThan(50);
    });
  });
});
