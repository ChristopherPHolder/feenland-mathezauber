import { describe, expect, it } from 'vite-plus/test';
import {
  BIG_WINDOWS,
  BUILD_TOWERS,
  COUNT_TOWERS,
  FIRST_OUTLINES,
  FIRST_WINDOWS,
  FLIP_OUTLINES,
  LAKE_WINDOWS,
  outlineSolution,
  PAIR_WINDOWS,
  SEVEN_OUTLINES,
  TURN_OUTLINES,
  VIEW_TOWERS,
} from './glass-designs';
import {
  coverOf,
  cubeCount,
  distinctPoses,
  edgePath,
  fits,
  flipPose,
  halfWindow,
  isGiven,
  isSymmetric,
  mirrorIndex,
  mirrorMistakes,
  normalize,
  outlineEdges,
  paintCells,
  parseGrid,
  parseOutline,
  parseTower,
  PIECE_SHAPES,
  pieceAdvice,
  quarterKey,
  shapeOf,
  snap,
  solve,
  symmetryLines,
  towerView,
  turnPose,
  turnTower,
  visibleCubes,
} from './glass-shapes';

describe('mirror windows', () => {
  const grid = { ...parseGrid(['a..a', '.bb.']), line: 'vertical' as const };

  it('finds each cell’s mirror image across every kind of line', () => {
    expect(mirrorIndex(grid, 'vertical', 0)).toBe(3);
    expect(mirrorIndex(grid, 'horizontal', 1)).toBe(5);
    expect(mirrorIndex({ w: 3, h: 3 }, 'diagonal', 1)).toBe(3);
    expect(mirrorIndex({ w: 3, h: 3 }, 'diagonal', 4)).toBe(4);
  });

  it('gives the left half, the top half, or the cells on and above the diagonal', () => {
    expect(isGiven(grid, 'vertical', 1)).toBe(true);
    expect(isGiven(grid, 'vertical', 2)).toBe(false);
    expect(isGiven({ w: 2, h: 4 }, 'horizontal', 3)).toBe(true);
    expect(isGiven({ w: 2, h: 4 }, 'horizontal', 4)).toBe(false);
    expect(isGiven({ w: 3, h: 3 }, 'diagonal', 4)).toBe(true);
    expect(isGiven({ w: 3, h: 3 }, 'diagonal', 3)).toBe(false);
  });

  it('counts the cells that do not match their mirror image', () => {
    const half = halfWindow(grid);
    expect(half).toEqual([1, 0, 0, 0, 0, 2, 0, 0]);
    expect(mirrorMistakes(grid, half)).toBe(2);
    expect(mirrorMistakes(grid, grid.cells)).toBe(0);
    // Painting a cell that should stay clear is a mistake too.
    expect(mirrorMistakes(grid, [1, 0, 1, 1, 0, 2, 2, 0])).toBe(1);
  });

  it('builds every window in the pattern book symmetric, with something to glaze', () => {
    for (const window of [...FIRST_WINDOWS, ...PAIR_WINDOWS, ...LAKE_WINDOWS, ...BIG_WINDOWS]) {
      expect(isSymmetric(window, window.line)).toBe(true);
      expect(paintCells(window).some((index) => window.cells[index] > 0)).toBe(true);
    }
    expect(FIRST_WINDOWS.every((w) => new Set(w.cells.filter(Boolean)).size === 1)).toBe(true);
    expect(BIG_WINDOWS.map((w) => w.line)).toContain('diagonal');
  });

  it('lists the lines a window is symmetric about', () => {
    expect(symmetryLines(parseGrid(['ab', 'ab']))).toEqual(['horizontal']);
    expect(symmetryLines(parseGrid(['ab', 'ba']))).toEqual(['diagonal']);
  });
});

describe('glass pieces', () => {
  it('turns a piece clockwise a quarter at a time and back round to where it was', () => {
    const home = shapeOf('para', { turn: 0, flip: false });
    let pose = { turn: 0, flip: false };
    for (let i = 0; i < 4; i++) pose = turnPose(pose);
    expect(shapeOf('para', pose)).toEqual(home);
    // The parallelogram stands up after one turn: one cell wide and two tall.
    const up = shapeOf('para', turnPose({ turn: 0, flip: false }));
    expect(Math.max(...up.map((q) => q[0]))).toBe(0);
    expect(Math.max(...up.map((q) => q[1]))).toBe(1);
  });

  it('flips a piece over where it lies', () => {
    const turned = { turn: 1, flip: false };
    expect(flipPose(flipPose(turned))).toEqual(turned);
    // The small triangle's right angle moves from the bottom left to the bottom right.
    expect(shapeOf('small', flipPose({ turn: 0, flip: false }))).toEqual(
      normalize([
        [0, 0, 1],
        [0, 0, 2],
      ]),
    );
  });

  it('only needs flipping for the parallelogram: the other shapes turn into their mirror', () => {
    expect(distinctPoses('square')).toHaveLength(1);
    expect(distinctPoses('rect')).toHaveLength(2);
    expect(distinctPoses('small')).toHaveLength(4);
    expect(distinctPoses('para')).toHaveLength(4);
    expect(distinctPoses('para', false)).toHaveLength(2);
    const flipped = JSON.stringify(shapeOf('para', { turn: 0, flip: true }));
    const turns = [0, 1, 2, 3].map((turn) =>
      JSON.stringify(shapeOf('para', { turn, flip: false })),
    );
    expect(turns).not.toContain(flipped);
  });

  it('keeps every shape’s area the same however it lies', () => {
    for (const kind of Object.keys(PIECE_SHAPES) as (keyof typeof PIECE_SHAPES)[])
      for (const pose of distinctPoses(kind))
        expect(shapeOf(kind, pose)).toHaveLength(PIECE_SHAPES[kind].length);
  });

  it('snaps a dropped piece to the nearest spot where it fits, or lets it bounce', () => {
    const house = parseOutline(['JL', '##']);
    const roof = { turn: 0, flip: false };
    expect(snap(house, new Set(), 'medium', roof, 0.3, -0.2)).toEqual({ x: 0, y: 0 });
    const roofOnly = parseOutline(['JL']);
    expect(snap(roofOnly, new Set(), 'medium', roof, 0.4, 1.3)).toBeNull();
    expect(snap(roofOnly, new Set(), 'medium', turnPose(roof), 0, 0)).toBeNull();
    const taken = coverOf([{ kind: 'square', pose: roof, x: 0, y: 1 }]);
    expect(snap(house, taken, 'square', roof, 0.2, 1)).toEqual({ x: 1, y: 1 });
    expect(fits(house, taken, { kind: 'square', pose: roof, x: 0, y: 1 })).toBe(false);
  });

  it('says turn it or flip it without saying where the piece goes', () => {
    const roof = parseOutline(['JL']);
    expect(pieceAdvice(roof, new Set(), 'medium', { turn: 2, flip: false })).toBe('turn');
    expect(pieceAdvice(roof, new Set(), 'medium', { turn: 0, flip: false })).toBe('spot');
    const hut = parseOutline(['JF']);
    expect(pieceAdvice(hut, new Set(), 'para', { turn: 0, flip: true })).toBe('flip');
    expect(pieceAdvice(hut, new Set(), 'square', { turn: 0, flip: false })).toBe('stuck');
  });

  it('draws an outline’s edge without the lines inside it', () => {
    const square = parseOutline(['#']);
    expect(outlineEdges(square)).toHaveLength(4);
    expect(outlineEdges(parseOutline(['##']))).toHaveLength(6);
    expect(edgePath(square, 10)).toContain('M0 0L10 0');
    expect(square.has(quarterKey(0, 0, 2))).toBe(true);
  });

  it('can fill every outline in the pattern book with its own pieces', () => {
    for (const outline of [
      ...FIRST_OUTLINES,
      ...TURN_OUTLINES,
      ...FLIP_OUTLINES,
      ...SEVEN_OUTLINES,
    ]) {
      const solution = outlineSolution(outline);
      expect(solution.map((p) => p.kind).sort()).toEqual([...outline.kinds].sort());
      expect(coverOf(solution)).toEqual(parseOutline(outline.rows));
    }
    expect(solve(parseOutline(['##']), ['small'])).toBeNull();
  });

  it('puts a parallelogram in every flip window', () => {
    for (const outline of FLIP_OUTLINES) expect(outline.kinds).toContain('para');
  });
});

describe('crystal towers', () => {
  const tower = parseTower(['21', '13']);

  it('counts every cube, hidden ones too', () => {
    expect(cubeCount(tower)).toBe(7);
    // From the front right, the cube under the back-left top is hidden.
    expect(visibleCubes(parseTower(['22', '22']))).toBe(7);
    expect(visibleCubes(parseTower(['1']))).toBe(1);
  });

  it('draws the tower from above, from the front and from the right', () => {
    expect(towerView(parseTower(['20', '13']), 'top').cells).toEqual([1, 0, 1, 1]);
    const front = towerView(tower, 'front');
    expect(front).toMatchObject({ w: 2, h: 3 });
    expect(front.cells).toEqual([0, 1, 1, 1, 1, 1]);
    // From the right the front row is on the left: 3 tall, then the back row's 2.
    expect(towerView(tower, 'side').cells).toEqual([1, 0, 1, 1, 1, 1]);
  });

  it('turns the tower a quarter as seen from above', () => {
    const turned = turnTower(parseTower(['12', '34']));
    expect(turned.heights).toEqual([3, 1, 4, 2]);
    let back = turned;
    for (let i = 0; i < 3; i++) back = turnTower(back);
    expect(back.heights).toEqual([1, 2, 3, 4]);
  });

  it('keeps every tower in the book standing on the plate', () => {
    for (const t of [...COUNT_TOWERS, ...BUILD_TOWERS, ...VIEW_TOWERS]) {
      expect(t.heights).toHaveLength(t.w * t.d);
      expect(Math.max(...t.heights)).toBeLessThanOrEqual(4);
      expect(cubeCount(t)).toBeGreaterThan(1);
    }
  });
});
