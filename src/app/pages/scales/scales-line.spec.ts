import { describe, expect, it } from 'vite-plus/test';
import type {
  BalanceTask,
  CompareTask,
  DialTask,
  JugTask,
  MissingTask,
  OrderTask,
  PourTask,
} from './scales-levels';
import {
  addWeight,
  answerCompare,
  canPour,
  checkPour,
  chooseThing,
  difference,
  emptyPot,
  layWeight,
  lineTilt,
  pieces,
  pour,
  removeWeight,
  startLine,
  submitEntry,
  togglePan,
  typeDigit,
  usedFewest,
  weigh,
} from './scales-line';

const pumpkin: BalanceTask = {
  kind: 'balance',
  unit: 'kg',
  left: [{ kind: 'item', item: 'pumpkin', amount: 7 }],
  right: [],
  side: 'right',
  sizes: [10, 5, 2, 1],
  need: 7,
  item: 'pumpkin',
  equation: false,
};

describe('balancing a line', () => {
  it('tips toward the pumpkin before any weight goes on', () => {
    const line = startLine(pumpkin);
    expect(difference(line)).toBe(7);
    expect(lineTilt(line)).toBeGreaterThan(0);
  });

  it('is held level while weights go on, and tips the heavy side down when weighed', () => {
    let line = addWeight(startLine(pumpkin), 5);
    expect(line.held).toBe(true);
    expect(lineTilt(line)).toBe(0);
    line = weigh(line);
    expect(line.verdict).toBe('leftDown');
    expect(line.slips).toBe(1);
    expect(lineTilt(line)).toBeGreaterThan(0);
    line = weigh(addWeight(addWeight(line, 10), 2));
    expect(line.verdict).toBe('rightDown');
    expect(lineTilt(line)).toBeLessThan(0);
  });

  it('cooks once both sides weigh the same, and knows the fewest weights', () => {
    const line = weigh(addWeight(addWeight(startLine(pumpkin), 5), 2));
    expect(line.done).toBe(true);
    expect(line.verdict).toBe('level');
    expect(usedFewest(line)).toBe(true);
    const slow = weigh(
      [1, 1, 5].reduce((state, size) => addWeight(state, size), startLine(pumpkin)),
    );
    expect(slow.done).toBe(true);
    expect(usedFewest(slow)).toBe(false);
  });

  it('takes a weight back off the pan', () => {
    const line = removeWeight(addWeight(addWeight(startLine(pumpkin), 5), 10), 1);
    expect(line.placed).toEqual([5]);
  });

  it('ignores weights the level does not offer', () => {
    const line = startLine(pumpkin);
    expect(addWeight(line, 3)).toBe(line);
  });

  it('fills the gap on either pan of an equation, 4 + 5 = 7 + □', () => {
    const task: BalanceTask = {
      ...pumpkin,
      left: [
        { kind: 'weight', amount: 4 },
        { kind: 'weight', amount: 5 },
      ],
      right: [{ kind: 'weight', amount: 7 }],
      side: 'right',
      need: 2,
      equation: true,
    };
    expect(weigh(addWeight(startLine(task), 2)).done).toBe(true);
  });

  it('spots "= means the answer comes next" when the pan gets the other side’s total', () => {
    const task: BalanceTask = {
      ...pumpkin,
      left: [{ kind: 'weight', amount: 7 }],
      right: [
        { kind: 'weight', amount: 4 },
        { kind: 'weight', amount: 5 },
      ],
      side: 'left',
      need: 2,
      equation: true,
    };
    const nine = weigh([5, 2, 2].reduce((s, w) => addWeight(s, w), startLine(task)));
    expect(nine.mistake).toBe('sameAs');
    const three = weigh(addWeight(addWeight(startLine(task), 2), 1));
    expect(three.mistake).toBeNull();
    expect(addWeight(nine, 1).mistake).toBeNull();
  });

  it('never calls a plain pumpkin balance a misunderstanding', () => {
    expect(weigh(addWeight(startLine(pumpkin), 5)).mistake).toBeNull();
  });
});

describe('a mystery box', () => {
  const task: MissingTask = {
    kind: 'missing',
    unit: 'kg',
    left: [
      { kind: 'weight', amount: 7 },
      { kind: 'mystery', amount: 2 },
    ],
    right: [
      { kind: 'weight', amount: 4 },
      { kind: 'weight', amount: 5 },
    ],
    answer: 2,
  };

  it('sits level, because the box already weighs the right amount', () => {
    expect(lineTilt(startLine(task))).toBe(0);
  });

  it('swaps a wrong number in for the box, so the beam shows which side is heavier', () => {
    let line = submitEntry(typeDigit(startLine(task), 5));
    expect(line.done).toBe(false);
    expect(line.guess).toBe(5);
    expect(line.verdict).toBe('leftDown');
    expect(lineTilt(line)).toBeGreaterThan(0);
    line = submitEntry(typeDigit(line, 1));
    expect(line.verdict).toBe('rightDown');
    line = submitEntry(typeDigit(line, 2));
    expect(line.done).toBe(true);
    expect(line.slips).toBe(2);
  });

  it('spots the other side’s total, or everything added up, typed for the box', () => {
    const type = (n: number) =>
      submitEntry([...String(n)].reduce((s, d) => typeDigit(s, Number(d)), startLine(task)));
    expect(type(9).mistake).toBe('sameAs');
    expect(type(16).mistake).toBe('sameAs');
    expect(type(3).mistake).toBeNull();
  });

  it('spots the other side’s total for boxes that share it, □ + □ = 14', () => {
    const twins: MissingTask = {
      kind: 'missing',
      unit: 'kg',
      left: [{ kind: 'weight', amount: 14 }],
      right: [
        { kind: 'mystery', amount: 7 },
        { kind: 'mystery', amount: 7 },
      ],
      answer: 7,
    };
    const line = submitEntry(typeDigit(typeDigit(startLine(twins), 1), 4));
    expect(line.mistake).toBe('sameAs');
  });
});

describe('reading a dial', () => {
  const task: DialTask = {
    kind: 'dial',
    unit: 'g',
    dial: { max: 1000, step: 50, label: 250 },
    amount: 650,
    item: 'butter',
  };

  it('asks again after a wrong reading without saying more or less', () => {
    const line = submitEntry([6, 0, 0].reduce((s, d) => typeDigit(s, d), startLine(task)));
    expect(line.verdict).toBe('misread');
    expect(line.entry).toBe('');
    expect(submitEntry([6, 5, 0].reduce((s, d) => typeDigit(s, d), line)).done).toBe(true);
  });

  it('spots every mark counted as 1, and a reading one mark off', () => {
    const read = (digits: number[]) =>
      submitEntry(digits.reduce((s, d) => typeDigit(s, d), startLine(task)));
    expect(read([1, 3]).mistake).toBe('eachMark');
    expect(read([6, 0, 0]).mistake).toBe('nearMark');
    expect(read([7, 0, 0]).mistake).toBe('nearMark');
    expect(read([5, 0, 0]).mistake).toBeNull();
  });
});

describe('pouring', () => {
  const task: PourTask = {
    kind: 'pour',
    unit: 'l',
    target: 1500,
    jugs: [1000, 500],
    capacity: 3000,
    item: 'milk',
  };

  it('says under or over the line, and cooks right on it', () => {
    let line = checkPour(pour(startLine(task), 1000));
    expect(line.verdict).toBe('under');
    line = checkPour(pour(pour(line, 500), 500));
    expect(line.verdict).toBe('over');
    line = checkPour(pour(pour(emptyPot(line), 1000), 500));
    expect(line.done).toBe(true);
    expect(usedFewest(line)).toBe(true);
  });

  it('never pours past the rim of the pot', () => {
    const line = pour(pour(pour(startLine(task), 1000), 1000), 1000);
    expect(canPour(line, 500)).toBe(false);
  });
});

describe('heavier or lighter', () => {
  const task: CompareTask = {
    kind: 'compare',
    unit: 'kg',
    left: { kind: 'item', item: 'flour', amount: 4 },
    right: { kind: 'item', item: 'potatoes', amount: 11 },
    ask: 'heavier',
    claim: 'left',
    labelled: true,
  };

  it('holds a labelled beam until the child picks the right one', () => {
    let line = answerCompare(startLine(task), 'left');
    expect(line.verdict).toBe('wrongPick');
    expect(lineTilt(line)).toBe(0);
    line = answerCompare(line, 'right');
    expect(line.done).toBe(true);
    expect(lineTilt(line)).toBeLessThan(0);
  });
});

describe('weights on both pans', () => {
  const task: BalanceTask = {
    kind: 'balance',
    unit: 'kg',
    left: [{ kind: 'item', item: 'cheese', amount: 2 }],
    right: [],
    side: 'right',
    sizes: [3, 1],
    need: 2,
    item: 'cheese',
    equation: false,
    either: true,
  };

  it('levels 2 kg with 3 kg across from it and 1 kg beside it', () => {
    let line = weigh(layWeight(startLine(task), 3, 'right'));
    expect(line.verdict).toBe('rightDown');
    line = weigh(layWeight(line, 1, 'left'));
    expect(line).toMatchObject({ done: true, placed: [3], across: [1], slips: 1 });
    expect(usedFewest(line)).toBe(true);
  });

  it('has each weight only once: it moves over, or comes off again', () => {
    const line = layWeight(layWeight(startLine(task), 1, 'left'), 1, 'right');
    expect(line).toMatchObject({ placed: [1], across: [] });
    expect(pieces(layWeight(line, 1, 'right'))).toBe(0);
    expect(layWeight(line, 5, 'left')).toBe(line);
  });
});

describe('finding the heaviest', () => {
  const task: OrderTask = {
    kind: 'order',
    unit: 'kg',
    things: [
      { kind: 'item', item: 'pillow', amount: 1 },
      { kind: 'item', item: 'rock', amount: 7 },
      { kind: 'item', item: 'honey', amount: 2 },
    ],
    ask: 'heaviest',
  };

  it('tips to the heavier one, and takes no third thing', () => {
    const line = togglePan(togglePan(startLine(task), 0), 1);
    expect(lineTilt(line)).toBeLessThan(0);
    expect(togglePan(line, 2)).toBe(line);
  });

  it('counts each pair once and answers only after enough weighings', () => {
    let line = togglePan(togglePan(startLine(task), 0), 1);
    expect(chooseThing(line, 1)).toBe(line);
    // The same two again teach nothing new.
    line = togglePan(togglePan(line, 0), 0);
    expect(line.weighings).toHaveLength(1);
    line = togglePan(togglePan(line, 0), 2);
    expect(chooseThing(line, 2)).toMatchObject({ slips: 1, verdict: 'wrongPick', done: false });
    const done = chooseThing(line, 1);
    expect(done.done).toBe(true);
    expect(usedFewest(done)).toBe(true);
  });
});

describe('the measuring jug', () => {
  const jug: JugTask = {
    kind: 'jug',
    unit: 'ml',
    dial: { max: 1000, step: 100, label: 200 },
    amount: 300,
    target: 700,
    item: 'water',
  };
  const answer = (task: JugTask, value: number) =>
    submitEntry([...String(value)].reduce((s, d) => typeDigit(s, Number(d)), startLine(task)));

  it('wants what is missing up to the line, and spots the water or the line typed instead', () => {
    expect(answer(jug, 400).done).toBe(true);
    expect(answer(jug, 300).mistake).toBe('wholeJug');
    expect(answer(jug, 700).mistake).toBe('wholeJug');
    expect(answer(jug, 4).mistake).toBe('eachMark');
    expect(answer(jug, 500).mistake).toBe('nearMark');
  });

  it('is only read when there is no line', () => {
    expect(answer({ ...jug, target: null }, 300).done).toBe(true);
    expect(answer({ ...jug, target: null }, 400).mistake).toBe('nearMark');
  });
});
