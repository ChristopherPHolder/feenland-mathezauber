import { describe, expect, it } from 'vite-plus/test';
import { dropAt } from './bridge-fx';
import { DECK, PIECE, stepX } from './bridge-layout';
import {
  calmCross,
  CLOUD_REACH,
  cloudFit,
  settleIn,
  settleOut,
  crossedSpot,
  crossShare,
  DECK_REACH,
  deckSections,
  FRIENDS,
  gapSpan,
  JOINT,
  pilingSpots,
  PITCH,
  restPlace,
  tossPoint,
  waitSpot,
  worldLength,
} from './bridge-world-plan';

const gap = { span: 20, gapAt: 6, placed: 3, length: 5 };

describe('gaps with more than one piece in them', () => {
  it('props up both ends of a hole in the middle, and lays the deck from the far edge', () => {
    const middle = gapSpan({ span: 20, gapAt: 2, placed: 4, length: 5, after: 3 });
    const at = (step: number) => stepX(20, step);
    expect([middle.open, middle.right, middle.far].map((x) => x.toFixed(6))).toEqual(
      [at(6), at(11), at(14)].map((x) => x.toFixed(6)),
    );
    expect(middle.props).toEqual([middle.open, middle.right]);
    for (const section of deckSections([middle]))
      expect(section.to <= middle.left + 1e-6 || section.from >= middle.far - 1e-6).toBe(true);
    expect(pilingSpots([middle])).toEqual(expect.arrayContaining([middle.open, middle.right]));
  });

  it('puts a piling under every joint of equal pieces', () => {
    const equal = gapSpan({ span: 20, gapAt: 2, placed: 10, pieces: 2, length: 5 });
    expect(equal.props.map((x) => x.toFixed(6))).toEqual(
      [stepX(20, 7), stepX(20, 12)].map((x) => x.toFixed(6)),
    );
  });
});

describe('where a gap is on the bridge', () => {
  it('has its edges on the ruler steps the page measures with', () => {
    const span = gapSpan(gap);
    expect(span.left).toBeCloseTo(stepX(20, 6), 9);
    expect(span.open).toBeCloseTo(stepX(20, 9), 9);
    expect(span.right).toBeCloseTo(stepX(20, 14), 9);
    // Nothing lies at the far end, so the open part goes up to the deck, with no props in between.
    expect(span.far).toBe(span.right);
    expect(span.props).toEqual([]);
  });

  it('moves along with the bridge while the next gap slides in', () => {
    const here = gapSpan(gap);
    const next = gapSpan(gap, PITCH);
    expect(next.left - here.left).toBeCloseTo(PITCH, 9);
    expect(next.right - next.open).toBeCloseTo(here.right - here.open, 9);
  });

  it('makes a piece cut on the log exactly as long as the steps it bridges', () => {
    const span = gapSpan(gap);
    expect(worldLength(20, 5)).toBeCloseTo(span.right - span.open, 9);
    expect(worldLength(100, 37)).toBeCloseTo(3.7, 9);
  });
});

describe('the deck round the gaps', () => {
  const gaps = [gapSpan(gap), gapSpan({ span: 10, gapAt: 2, placed: 0, length: 6 }, PITCH)];
  const sections = deckSections(gaps);

  it('reaches from one end to the other and leaves exactly the gaps open', () => {
    expect(sections[0].from).toBe(DECK_REACH.left);
    expect(sections[sections.length - 1].to).toBe(DECK_REACH.right);
    const holes: [number, number][] = [];
    for (let index = 1; index < sections.length; index++) {
      const hole = sections[index].from - sections[index - 1].to;
      expect(hole).toBeGreaterThanOrEqual(-1e-9);
      if (hole > 1e-6) holes.push([sections[index - 1].to, sections[index].from]);
    }
    expect(holes).toHaveLength(2);
    expect(holes[0][0]).toBeCloseTo(gaps[0].left, 9);
    expect(holes[0][1]).toBeCloseTo(gaps[0].right, 9);
    expect(holes[1][0]).toBeCloseTo(gaps[1].left, 9);
    expect(holes[1][1]).toBeCloseTo(gaps[1].right, 9);
  });

  it('never lays a section longer than one joint or without a length', () => {
    for (const section of sections) {
      expect(section.to - section.from).toBeGreaterThan(0);
      expect(section.to - section.from).toBeLessThanOrEqual(JOINT + 1e-9);
    }
  });

  it('ends at the bank on the last gap', () => {
    const bank = deckSections([gaps[0]], DECK_REACH.left, 5.55);
    expect(bank[bank.length - 1].to).toBe(5.55);
  });

  it('stands no piling in a gap, and one at each of its edges', () => {
    const spots = pilingSpots(gaps);
    for (const hole of gaps) {
      expect(spots.some((x) => x > hole.left && x < hole.right)).toBe(false);
      expect(spots.some((x) => x <= hole.left && hole.left - x < 0.2)).toBe(true);
      expect(spots.some((x) => x >= hole.right && x - hole.right < 0.2)).toBe(true);
    }
    expect([...spots].sort((a, b) => a - b)).toEqual(spots);
  });
});

describe('a tossed piece', () => {
  const from = { x: -3, y: 0.72, z: 1.6 };
  const to = { x: 1, y: PIECE.y, z: PIECE.z };

  it('leaves the bench and lands where it is to lie', () => {
    expect(tossPoint(0, from, to, 1.5)).toEqual(from);
    expect(tossPoint(1, from, to, 1.5)).toEqual(to);
    expect(tossPoint(7, from, to, 1.5)).toEqual(to);
  });

  it('flies in an arc over the straight line', () => {
    const half = tossPoint(0.5, from, to, 1.5);
    expect(half.y).toBeCloseTo((from.y + to.y) / 2 + 1.5, 9);
    expect(half.x).toBeCloseTo(-1, 9);
  });
});

describe('how a piece comes to rest', () => {
  const open = -1;
  const right = 3;

  it('lies flush in the gap when it fits', () => {
    expect(restPlace('fit', open, right, 4)).toEqual({ x: 1, y: PIECE.y, z: PIECE.z, tilt: 0 });
  });

  it('lies from the left edge and leaves a hole when it is short', () => {
    const lie = restPlace('short', open, right, 2.5);
    expect(lie.x - 1.25).toBeCloseTo(open, 9);
    expect(lie.x + 1.25).toBeLessThan(right);
    expect(lie.tilt).toBe(0);
  });

  it('leans up onto the far deck when it is long', () => {
    const lie = restPlace('long', open, right, 5);
    expect(lie.tilt).toBeGreaterThan(0);
    // Its left end is down in the gap at the left edge, its right end up over the deck.
    expect(lie.x - Math.cos(lie.tilt) * 2.5).toBeCloseTo(open, 9);
    expect(lie.y + Math.sin(lie.tilt) * 2.5).toBeGreaterThan(DECK.top);
    // Where it crosses the far edge its underside clears the deck.
    const atEdge = PIECE.y + Math.tan(lie.tilt) * (right - open);
    expect(atEdge - DECK.radius).toBeGreaterThanOrEqual(PIECE.y);
  });

  it('lies on top of the deck when the gap is too narrow to lean in', () => {
    const lie = restPlace('long', 0, 0.5, 1.5);
    expect(lie.tilt).toBe(0);
    expect(lie.y).toBeCloseTo(DECK.top + DECK.radius, 9);
  });
});

describe('the friends', () => {
  it('queue left of the gap without stepping into it, the leader in front', () => {
    for (let index = 0; index < FRIENDS; index++) {
      expect(waitSpot(-2, index)).toBeLessThan(-2.4);
      if (index > 0) expect(waitSpot(-2, index)).toBeLessThan(waitSpot(-2, index - 1));
    }
  });

  it('stand clear of the gap once over it, in the same order', () => {
    for (let index = 0; index < FRIENDS; index++) {
      expect(crossedSpot(3, index)).toBeGreaterThan(3.4);
      if (index > 0) expect(crossedSpot(3, index)).toBeLessThan(crossedSpot(3, index - 1));
    }
  });

  it('set off one after another and are all over when the crossing ends', () => {
    expect(crossShare(0, 0)).toBe(0);
    expect(crossShare(0.2, 0)).toBeGreaterThan(crossShare(0.2, 1));
    expect(crossShare(0.2, 2)).toBe(0);
    for (let index = 0; index < FRIENDS; index++) expect(crossShare(1, index)).toBe(1);
  });
});

describe('the rain', () => {
  it('keeps every drop under the cloud and between the cloud and the deck', () => {
    for (let index = 0; index < 54; index++)
      for (const t of [0, 0.37, 2.9, 41.3]) {
        const drop = dropAt(index, t, 1.2);
        expect(Math.abs(drop.x)).toBeLessThanOrEqual(1);
        expect(Math.abs(drop.z)).toBeLessThanOrEqual(1);
        expect(drop.k).toBeGreaterThanOrEqual(0);
        expect(drop.k).toBeLessThan(1);
      }
  });

  it('lets the drops fall, and not all in step', () => {
    expect(dropAt(3, 0.02, 1.2).k).toBeGreaterThan(dropAt(3, 0, 1.2).k);
    expect(dropAt(4, 0, 1.2).k).not.toBeCloseTo(dropAt(3, 0, 1.2).k, 2);
  });
});

describe('calm motion', () => {
  it('grows a piece in where it rests instead of tossing it, whole when the toss would land', () => {
    expect(settleIn(0)).toBeLessThan(0.01);
    expect(settleIn(0)).toBeGreaterThan(0);
    expect(settleIn(1)).toBe(1);
    expect(settleIn(3)).toBe(1);
    for (let k = 0.1; k <= 1; k += 0.1) expect(settleIn(k)).toBeGreaterThan(settleIn(k - 0.1));
  });

  it('shrinks a piece that does not fit away where it lies', () => {
    expect(settleOut(0)).toBe(1);
    expect(settleOut(-1)).toBe(1);
    expect(settleOut(1)).toBeLessThan(0.01);
    expect(settleOut(1)).toBeGreaterThan(0);
  });

  it('takes a friend over the gap without a run: small on one side, then big on the other', () => {
    expect(calmCross(0)).toEqual({ over: false, size: 1 });
    expect(calmCross(0.25).over).toBe(false);
    expect(calmCross(0.25).size).toBeLessThan(1);
    expect(calmCross(0.5).size).toBeLessThan(0.01);
    expect(calmCross(0.75).over).toBe(true);
    expect(calmCross(1)).toEqual({ over: true, size: 1 });
  });
});

describe('the rain cloud', () => {
  const heads = DECK.top + 0.7;
  const topOf = ({ y, scale }: { y: number; scale: number }) =>
    y + CLOUD_REACH.up * scale + CLOUD_REACH.bob;

  it('stays under the top of the picture, however low the sky is', () => {
    for (let top = 2.6; top <= 8; top += 0.1) {
      const fit = cloudFit(top, heads);
      expect(topOf(fit), `top ${top}`).toBeLessThanOrEqual(top - 0.05);
      expect(fit.scale).toBeGreaterThanOrEqual(0.5);
      expect(fit.scale).toBeLessThanOrEqual(1);
    }
  });

  it('is full size and clear of the friends where there is room', () => {
    const fit = cloudFit(4.2, heads);
    expect(fit.scale).toBe(1);
    expect(fit.y - CLOUD_REACH.down).toBeGreaterThanOrEqual(heads);
  });

  it('shrinks before it comes down over the friends, and never floats off into a tall sky', () => {
    const tight = cloudFit(heads + 0.9, heads);
    expect(tight.scale).toBeLessThan(1);
    expect(tight.y - CLOUD_REACH.down * tight.scale).toBeGreaterThanOrEqual(heads - 1e-9);
    expect(cloudFit(9, heads).y).toBe(cloudFit(12, heads).y);
  });
});
