import { MAX_RETURNS, MissedSum, missSum, RETURN_GAP, takeDue } from './race-retry';

describe('missed sums coming back', () => {
  const sum = { text: '7 × 8', answer: 56 };
  it('brings a missed sum back after two others, not straight away', () => {
    const queue = missSum([], sum, 4);
    expect(queue).toEqual([{ ...sum, due: 4 + RETURN_GAP + 1, returns: 0 }]);
    expect(takeDue(queue, 5).sum).toBeUndefined();
    expect(takeDue(queue, 6).sum).toBeUndefined();
    const due = takeDue(queue, 7);
    expect(due.sum?.text).toBe('7 × 8');
    expect(due.queue).toEqual([]);
  });
  it('remembers each sum once, oldest first', () => {
    let queue = missSum([], sum, 1);
    queue = missSum(queue, sum, 1);
    queue = missSum(queue, { text: '6 × 9', answer: 54 }, 2);
    expect(queue.map((missed) => missed.text)).toEqual(['7 × 8', '6 × 9']);
    expect(takeDue(queue, 10).sum?.text).toBe('7 × 8');
  });
  it('sends a sum missed again on its return round once more, then lets it go', () => {
    let back: MissedSum | undefined;
    let asked = 1;
    for (let turn = 0; turn < MAX_RETURNS; turn++) {
      const queue = missSum([], sum, asked, back);
      expect(queue).toHaveLength(1);
      asked = queue[0].due;
      back = takeDue(queue, asked).sum;
    }
    expect(back?.returns).toBe(MAX_RETURNS - 1);
    expect(missSum([], sum, asked, back)).toEqual([]);
  });
});
