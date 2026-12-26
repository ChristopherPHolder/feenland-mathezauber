import {
  GlassGrid,
  MirrorLine,
  MirrorWindow,
  parseGrid,
  parseOutline,
  parseTower,
  PieceKind,
  Placement,
  solve,
  Tower,
} from './glass-shapes';

/**
 * Iris's pattern book: the windows, piece outlines and towers the commissions draw from. All of
 * it is drawn for this game. Mirror windows are written as their made half and mirrored here,
 * so they are symmetric by construction; letters are glass colours (a ruby, b amber, c sky,
 * d leaf, e violet) and `.` is clear glass.
 */

/** A window from its left half: each row is mirrored onto the right. */
const across = (half: readonly string[]): GlassGrid =>
  parseGrid(half.map((row) => row + [...row].reverse().join('')));

/** A lake window from its top half: the rows are mirrored downwards. */
const lake = (top: readonly string[]): GlassGrid => parseGrid([...top, ...[...top].reverse()]);

/** A square window from the cells on and above its diagonal; the rest is mirrored. */
function corner(rows: readonly string[]): GlassGrid {
  const n = rows.length;
  const upper = parseGrid(rows);
  const cells = upper.cells.map((_, index) => {
    const row = Math.floor(index / n);
    const col = index % n;
    return col >= row ? upper.cells[index] : upper.cells[col * n + row];
  });
  return { w: n, h: n, cells };
}

const window = (grid: GlassGrid, line: MirrorLine): MirrorWindow => ({ ...grid, line });

/** Small windows with one colour, for the very first mirror line. */
export const FIRST_WINDOWS: readonly MirrorWindow[] = [
  across(['a..', 'aa.', '.aa', 'aa.', 'a..']),
  across(['..c', '.cc', 'c.c', '..c', '..c']),
  across(['.a', 'a.', 'aa', 'a.', '.a']),
  across(['b..', 'bb.', 'bbb', '...']),
  across(['.d.', '.d.', '...', 'd..', '.dd']),
  across(['e.', '.e', '.e', 'e.']),
].map((grid) => window(grid, 'vertical'));

/** Butterflies, tulips and lanterns with two colours, mirrored left to right. */
export const PAIR_WINDOWS: readonly MirrorWindow[] = [
  across(['a..', 'aa.', '.ab', 'aa.', 'a..']),
  across(['a.', 'aa', '.a', '.d', '.d']),
  across(['.b', 'b.', 'be', 'b.', '.b']),
  across(['..d', '.dd', 'ddd', '..b', '..b']),
  across(['a.', '.c', '.c', 'a.']),
  across(['..b', 'bbe', '.bb', '.b.']),
  across(['c.c', '.ca', 'c..', '.cc']),
].map((grid) => window(grid, 'vertical'));

/** Lake windows: a scene above the water line and its reflection below. */
export const LAKE_WINDOWS: readonly MirrorWindow[] = [
  lake(['..c..', '.ccc.', 'cc.cc']),
  lake(['.d...', 'ddd..', '.b..d']),
  lake(['..a..', '.aaa.', '.a.a.']),
  lake(['.b...', '.bb..', 'aaaa.']),
  lake(['e.e.e', 'eeeee', 'e...e']),
  lake(['d....d', 'dd..dd', 'd.bb.d']),
  lake(['...b..', '..bb..', '.cccc.']),
].map((grid) => window(grid, 'horizontal'));

/** Bigger windows with shapes standing away from the line, in every direction. */
export const BIG_WINDOWS: readonly MirrorWindow[] = [
  window(across(['a...', '.a..', 'a.b.', '.bb.', 'a.b.', '.a..']), 'vertical'),
  window(across(['.cc.', 'c..a', 'c..a', '.cc.', '..d.', '.dd.']), 'vertical'),
  window(across(['e..b', '.e..', '..e.', '..e.', '.e..', 'e..b']), 'vertical'),
  window(lake(['.d..d.', 'ddd.dd', '.b...d', '.b.aa.']), 'horizontal'),
  window(lake(['..ee..', '.e..e.', 'a.bb.a', '......']), 'horizontal'),
  window(lake(['c....c', '.c..c.', '..cc..', 'aa..aa']), 'horizontal'),
  window(corner(['a.b...', '.a.b..', '..a.c.', '...a.c', '....a.', '.....a']), 'diagonal'),
  window(corner(['..dd..', '...d..', '....b.', '.....b', '......', '......']), 'diagonal'),
  window(corner(['e....c', '.e..c.', '..e...', '...e..', '....e.', '.....e']), 'diagonal'),
  window(corner(['.aa...', '..a...', '...bb.', '....b.', '.....c', '......']), 'diagonal'),
];

/** What a piece outline shows, as a message key the game words for the order. */
export type OutlineName =
  | 'house'
  | 'boat'
  | 'fish'
  | 'cat'
  | 'mushroom'
  | 'candle'
  | 'rocket'
  | 'sailboat'
  | 'owl'
  | 'fox'
  | 'hut'
  | 'table'
  | 'steamboat'
  | 'bird'
  | 'car'
  | 'cottage'
  | 'fir'
  | 'ship'
  | 'tent'
  | 'pencil'
  | 'crown'
  | 'kite'
  | 'plane'
  | 'bench'
  | 'flag';

/** A window frame to fill with glass pieces, drawn as text (see `parseOutline`). */
export interface Outline {
  readonly name: OutlineName;
  readonly rows: readonly string[];
  readonly kinds: readonly PieceKind[];
}

/** The seven-piece set: two big triangles, a medium one, two small ones, a square and a parallelogram. */
export const SEVEN: readonly PieceKind[] = [
  'big',
  'big',
  'medium',
  'small',
  'small',
  'square',
  'para',
];

/** Three or four pieces, for the first glass-piece windows. */
export const FIRST_OUTLINES: readonly Outline[] = [
  { name: 'house', rows: ['JL', '##'], kinds: ['medium', 'square', 'square'] },
  { name: 'boat', rows: ['..L.', '7##F'], kinds: ['small', 'rect', 'small', 'small'] },
  { name: 'fish', rows: ['JLJ', '7F7'], kinds: ['medium', 'medium', 'small', 'small'] },
  { name: 'cat', rows: ['LJ', '##', '##'], kinds: ['small', 'small', 'big', 'big'] },
  { name: 'mushroom', rows: ['.JL.', 'J##L', '.##.'], kinds: ['big', 'big', 'rect'] },
  {
    name: 'candle',
    rows: ['.J.', '.#.', '.#.', '###'],
    kinds: ['small', 'rect', 'rect', 'square'],
  },
];

/** Four or five pieces that need turning. */
export const TURN_OUTLINES: readonly Outline[] = [
  {
    name: 'rocket',
    rows: ['.JL.', '.##.', 'J##L'],
    kinds: ['medium', 'rect', 'rect', 'small', 'small'],
  },
  {
    name: 'sailboat',
    rows: ['.L..', 'J#L.', '7##F'],
    kinds: ['small', 'rect', 'small', 'big', 'small'],
  },
  {
    name: 'owl',
    rows: ['LJ', '##', '##', '7F'],
    kinds: ['small', 'small', 'big', 'big', 'medium'],
  },
  {
    name: 'fox',
    rows: ['L..J', '####', '.7F.'],
    kinds: ['small', 'small', 'rect', 'rect', 'medium'],
  },
  { name: 'cat', rows: ['LJ', '##', '##'], kinds: ['small', 'small', 'big', 'big'] },
  { name: 'fish', rows: ['JLJ', '7F7'], kinds: ['medium', 'medium', 'small', 'small'] },
  { name: 'mushroom', rows: ['.JL.', 'J##L', '.##.'], kinds: ['big', 'big', 'rect'] },
  { name: 'tent', rows: ['.JL.', 'J##L'], kinds: ['medium', 'small', 'small', 'rect'] },
  {
    name: 'pencil',
    rows: ['JL', '##', '##', '##'],
    kinds: ['medium', 'rect', 'rect', 'square', 'square'],
  },
  { name: 'crown', rows: ['JLJL', '####'], kinds: ['medium', 'medium', 'rect', 'rect'] },
  {
    name: 'kite',
    rows: ['.JL.', 'J##L', '.7F.'],
    kinds: ['medium', 'small', 'rect', 'small', 'medium'],
  },
];

/** Windows with parallelograms, which only fit the right way up after flipping over. */
export const FLIP_OUTLINES: readonly Outline[] = [
  { name: 'table', rows: ['####', 'JF7L'], kinds: ['rect', 'rect', 'para', 'para'] },
  { name: 'steamboat', rows: ['..JF', '7##F'], kinds: ['small', 'rect', 'small', 'para'] },
  {
    name: 'bird',
    rows: ['7L.JF', '.J#L.'],
    kinds: ['para', 'para', 'square', 'small', 'small'],
  },
  { name: 'car', rows: ['.J#F', '####'], kinds: ['para', 'small', 'small', 'rect', 'rect'] },
  { name: 'hut', rows: ['J#', '##'], kinds: ['para', 'small', 'square', 'square'] },
  { name: 'plane', rows: ['JF..', '####', '7L..'], kinds: ['para', 'para', 'rect', 'rect'] },
  { name: 'bench', rows: ['####', '7L7L'], kinds: ['rect', 'rect', 'para', 'para'] },
  { name: 'flag', rows: ['#JF', '#7L', '#..'], kinds: ['rect', 'square', 'para', 'para'] },
];

/** Windows for the whole seven-piece set. */
export const SEVEN_OUTLINES: readonly Outline[] = [
  { name: 'cottage', rows: ['.JL.', 'J##L', '.##.', '.##.'], kinds: SEVEN },
  { name: 'rocket', rows: ['.JL.', '.##.', '.##.', 'J##L'], kinds: SEVEN },
  { name: 'fir', rows: ['.JL.', 'J##L', 'J##L', '.#..'], kinds: SEVEN },
  { name: 'ship', rows: ['...L..', '..##L.', '7####F'], kinds: SEVEN },
  { name: 'fox', rows: ['L..J', '####', '.##.', '.7F.'], kinds: SEVEN },
];

const solved = new Map<Outline, Placement[]>();

/** One way the outline's pieces fill it, worked out once. */
export function outlineSolution(outline: Outline): Placement[] {
  let solution = solved.get(outline);
  if (!solution) {
    solution = solve(parseOutline(outline.rows), outline.kinds) ?? [];
    solved.set(outline, solution);
  }
  return solution;
}

/** Towers to count, smallest first; some cubes stand hidden behind or under others. */
export const COUNT_TOWERS: readonly Tower[] = [
  ['21', '11'],
  ['12', '01'],
  ['22', '12'],
  ['31', '21'],
  ['321', '110'],
  ['212', '101'],
  ['32', '21', '10'],
  ['331', '210'],
  ['232', '121'],
  ['321', '221', '100'],
  ['432', '321'],
  ['333', '211', '100'],
].map(parseTower);

/**
 * Towers in a glass box as tall as their tallest stack, the fewest missing cubes first. The first
 * ones show their gaps from the front; for later ones a child has to turn the tower.
 */
export const FILL_TOWERS: readonly Tower[] = [
  ['21', '21'],
  ['12', '12'],
  ['22', '11'],
  ['13', '23'],
  ['31', '32'],
  ['211', '211'],
  ['220', '211'],
  ['333', '221'],
  ['321', '322'],
  ['222', '212', '110'],
  ['321', '321'],
  ['333', '322', '211'],
  ['332', '321', '221'],
  ['331', '311', '111'],
].map(parseTower);

/** Plans to build, from two squares to a plate of nine. */
export const BUILD_TOWERS: readonly Tower[] = [
  ['12'],
  ['21', '10'],
  ['13', '01'],
  ['22', '31'],
  ['123', '001'],
  ['302', '121'],
  ['31', '21', '11'],
  ['123', '012'],
  ['202', '131', '010'],
  ['312', '201', '100'],
].map(parseTower);

/**
 * Towers to build from a front and a side picture, smallest first: from one row, where the front
 * picture is the whole plan, to plates where the two pictures must be read together and more
 * than one tower is right.
 */
export const FACE_TOWERS: readonly Tower[] = [
  ['12'],
  ['2', '1'],
  ['21', '10'],
  ['12', '01'],
  ['31', '20'],
  ['13', '21'],
  ['123', '001'],
  ['31', '21', '11'],
  ['302', '121'],
  ['202', '131', '010'],
].map(parseTower);

/** Towers to see from above, the front and the side: they look different from each side. */
export const VIEW_TOWERS: readonly Tower[] = [
  ['21', '01'],
  ['12', '30'],
  ['310', '120'],
  ['102', '231'],
  ['31', '20', '11'],
  ['021', '310'],
  ['13', '02', '10'],
  ['230', '011', '100'],
].map(parseTower);
