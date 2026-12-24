/**
 * The beads Tilda weaves with. Every kind has its own shape, its own colour and its own note, so
 * a pattern can be seen, told apart without colours, and heard. The outlines are plain SVG path
 * data in a box from -50 to 50 (y down), drawn by the flat pictures and extruded by the 3D loom.
 */
export type BeadId = 'berry' | 'leaf' | 'star' | 'drop' | 'nut' | 'heart' | 'bloom' | 'shell';

export interface BeadLook {
  readonly id: BeadId;
  /** One letter for saved blankets. Never change it: saves hold these. */
  readonly code: string;
  readonly path: string;
  readonly color: string;
  /** The darker edge, and the shade round the thread hole. */
  readonly shade: string;
  /** Its step on the tune's five-note scale. */
  readonly note: number;
}

const round = (value: number) => Math.round(value * 10) / 10;
const at = (degrees: number, radius: number) => {
  const angle = (degrees * Math.PI) / 180;
  return `${round(Math.cos(angle) * radius)} ${round(Math.sin(angle) * radius)}`;
};

function starPath(): string {
  const points = Array.from({ length: 10 }, (_, n) => at(-90 + n * 36, n % 2 ? 26 : 50));
  return `M${points.join('L')}Z`;
}

function bloomPath(): string {
  const start = -90 - 36;
  let path = `M${at(start, 27)}`;
  for (let petal = 0; petal < 5; petal++) {
    const from = start + petal * 72;
    path += `C${at(from + 2, 62)} ${at(from + 70, 62)} ${at(from + 72, 27)}`;
  }
  return `${path}Z`;
}

export const BEADS: readonly BeadLook[] = [
  {
    id: 'berry',
    code: 'b',
    path: 'M-42 0C-42 -23.2 -23.2 -42 0 -42C23.2 -42 42 -23.2 42 0C42 23.2 23.2 42 0 42C-23.2 42 -42 23.2 -42 0Z',
    color: '#ea4b50',
    shade: '#97212c',
    note: 0,
  },
  {
    id: 'leaf',
    code: 'l',
    path: 'M-42 42C-52 -4 -14 -46 42 -42C52 4 14 46 -42 42Z',
    color: '#46b04f',
    shade: '#1f6630',
    note: 2,
  },
  { id: 'star', code: 's', path: starPath(), color: '#ffc62e', shade: '#946000', note: 4 },
  {
    id: 'drop',
    code: 'd',
    path: 'M0 -49C10 -29 37 -9 37 13C37 34 20 47 0 47C-20 47 -37 34 -37 13C-37 -9 -10 -29 0 -49Z',
    color: '#3d8df0',
    shade: '#174f9c',
    note: 1,
  },
  {
    id: 'nut',
    code: 'n',
    path: 'M-28 -39L28 -39Q39 -39 39 -28L39 28Q39 39 28 39L-28 39Q-39 39 -39 28L-39 -28Q-39 -39 -28 -39Z',
    color: '#f08a35',
    shade: '#8c420c',
    note: 3,
  },
  {
    id: 'heart',
    code: 'h',
    path: 'M0 45C-16 30 -47 10 -47 -14C-47 -32 -34 -42 -21 -42C-11 -42 -3 -36 0 -27C3 -36 11 -42 21 -42C34 -42 47 -32 47 -14C47 10 16 30 0 45Z',
    color: '#9560da',
    shade: '#552a92',
    note: 5,
  },
  { id: 'bloom', code: 'f', path: bloomPath(), color: '#ff86bd', shade: '#a83270', note: 6 },
  {
    id: 'shell',
    code: 't',
    path: 'M-8 -39Q0 -52 8 -39L46 27Q53 41 37 41L-37 41Q-53 41 -46 27Z',
    color: '#1fb8b0',
    shade: '#0b6964',
    note: 7,
  },
];

const BY_ID = new Map(BEADS.map((bead) => [bead.id, bead]));
const BY_CODE = new Map(BEADS.map((bead) => [bead.code, bead]));

export const beadLook = (id: BeadId): BeadLook => BY_ID.get(id)!;
export const beadOfCode = (code: string): BeadLook | undefined => BY_CODE.get(code);
export const BEAD_IDS: readonly BeadId[] = BEADS.map((bead) => bead.id);

/** A number bead: a pale wooden disc its number is written on. */
export const DISC = {
  code: 'o',
  path: 'M-47 0C-47 -26 -26 -47 0 -47C26 -47 47 -26 47 0C47 26 26 47 0 47C-26 47 -47 26 -47 0Z',
  color: '#fff2d6',
  shade: '#b07a3c',
} as const;

/** One tile of a growing staircase. */
export const TILE = {
  code: 'q',
  path: 'M-38 -46L38 -46Q46 -46 46 -38L46 38Q46 46 38 46L-38 46Q-46 46 -46 38L-46 -38Q-46 -46 -38 -46Z',
  color: '#38b6c9',
  shade: '#12626f',
  fresh: '#ffb340',
  freshShade: '#96580a',
} as const;

/** The ribbon colours of the child's own loom, and of the blankets (one per level, in turn). */
export const CLOTHS: readonly { readonly band: string; readonly edge: string }[] = [
  { band: '#3f3a78', edge: '#ffd98a' },
  { band: '#7c2f5b', edge: '#ffe3b0' },
  { band: '#1f5d5a', edge: '#ffe08f' },
  { band: '#8a4a1f', edge: '#ffeec2' },
  { band: '#2f5590', edge: '#ffd9a0' },
  { band: '#54407f', edge: '#ffd1e0' },
];

/** How many beads one row of a blanket holds. */
export const ROW_BEADS = 12;
/** A gap in a blanket's row. */
export const ROW_GAP = '.';

export type RowPart =
  | { readonly kind: 'bead'; readonly look: BeadLook }
  | { readonly kind: 'disc' | 'tile' | 'gap' };

/** What a saved row's letters stand for; anything unknown is a gap. */
export function rowParts(row: string): readonly RowPart[] {
  return [...row].map((code) => {
    const look = beadOfCode(code);
    if (look) return { kind: 'bead', look };
    return { kind: code === DISC.code ? 'disc' : code === TILE.code ? 'tile' : 'gap' };
  });
}

/** A row of a blanket made by laying `beads` again and again. */
export function rowOf(beads: readonly BeadId[]): string {
  return Array.from({ length: ROW_BEADS }, (_, n) => beadLook(beads[n % beads.length]).code).join(
    '',
  );
}

const ROW = new RegExp(`^[blsdnhftoq.]{${ROW_BEADS}}$`);
export const isRow = (value: unknown): value is string =>
  typeof value === 'string' && ROW.test(value);
