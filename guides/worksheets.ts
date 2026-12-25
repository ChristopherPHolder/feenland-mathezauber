/**
 * The printable worksheets on the guide pages. The build draws one sheet into each page's HTML, and
 * the same file runs in the browser to draw new ones: it must stay free of imports and use only
 * TypeScript that can be stripped (no enums, no parameter properties).
 */
export type SheetLocale = 'de' | 'en' | 'fr' | 'es';
export const SHEET_KINDS = [
  'walls',
  'bonds',
  'crossing',
  'tables',
  'compare',
  'clock',
  'remainder',
  'hundred',
  'dots',
  'money',
  'area',
  'rounding',
] as const;
export type SheetKind = (typeof SHEET_KINDS)[number];

export interface SheetOptions {
  readonly kind: SheetKind;
  readonly level: number;
  readonly seed: number;
  readonly locale: SheetLocale;
  readonly solved: boolean;
}

type Random = () => number;
/** Draws one exercise; `gap` stands where the child writes. */
type Draw = (random: Random, gap: Gap, words: SheetWords) => string;
type Gap = (answer: string | number) => string;

interface SheetWords {
  readonly upTo: (n: number) => string;
  readonly gaps: string;
  readonly rows: (n: number) => string;
  readonly mixed: string;
  readonly plus: string;
  readonly minus: string;
  readonly table: (n: number) => string;
  readonly sums: string;
  readonly clock: readonly [string, string, string, string];
  readonly time: (hour: number, minute: number, gap: Gap) => string;
  readonly times: string;
  readonly divide: string;
  readonly rest: string;
  readonly hundred: readonly [string, string, string];
  readonly price: string;
  readonly paid: string;
  readonly change: string;
  readonly cents: string;
  readonly area: string;
  readonly around: string;
  readonly corner: string;
  readonly nearest: string;
  /** What the pictures show, for a child who hears the sheet: never the answer itself. */
  readonly hands: (short: string, long: string) => string;
  readonly on: (n: number) => string;
  readonly between: (a: number, b: number) => string;
  readonly marksAfter: (marks: number, n: number) => string;
  readonly dotRows: string;
  readonly squareRows: string;
  readonly place: (row: number, column: number) => string;
}

const digital = (hour: number, minute: number, gap: Gap) =>
  `${gap(hour)} : ${gap(String(minute).padStart(2, '0'))}`;

const WORDS: Readonly<Record<SheetLocale, SheetWords>> = {
  de: {
    upTo: (n) => `bis ${n}`,
    gaps: 'mit Lücken',
    rows: (n) => `${n} Reihen`,
    mixed: 'gemischt',
    plus: 'Plus',
    minus: 'Minus',
    table: (n) => `${n}er-Reihe`,
    sums: 'erst rechnen, dann vergleichen',
    clock: ['volle und halbe Stunden', 'Viertelstunden', 'Fünf-Minuten-Schritte', 'auf die Minute'],
    time: digital,
    times: '·',
    divide: ':',
    rest: 'R',
    hundred: ['Kreuze', 'verschiedene Formen', 'große Ausschnitte'],
    price: 'Preis',
    paid: 'bezahlt',
    change: 'Rückgeld',
    cents: 'mit Cent',
    area: 'Fläche (Kästchen)',
    around: 'Umfang (Kästchenseiten)',
    corner: 'mit fehlender Ecke',
    nearest: 'gerundet auf',
    hands: (short, long) => `Uhr: Der kurze Zeiger steht ${short}, der lange Zeiger ${long}.`,
    on: (n) => `auf der ${n}`,
    between: (a, b) => `zwischen ${a} und ${b}`,
    marksAfter: (marks, n) => `${marks} ${marks === 1 ? 'Strich' : 'Striche'} nach der ${n}`,
    dotRows: 'Volle Punkte in jeder Reihe',
    squareRows: 'Kästchen in jeder Reihe, von oben',
    place: (row, column) => `Reihe ${row}, Spalte ${column}:`,
  },
  en: {
    upTo: (n) => `to ${n}`,
    gaps: 'with gaps',
    rows: (n) => `${n} rows`,
    mixed: 'mixed',
    plus: 'Adding',
    minus: 'Taking away',
    table: (n) => `${n} times table`,
    sums: 'work it out first, then compare',
    clock: ['o’clock and half past', 'quarters', 'five-minute steps', 'to the minute'],
    time: digital,
    times: '×',
    divide: '÷',
    rest: 'r',
    hundred: ['crosses', 'different shapes', 'big pieces'],
    price: 'price',
    paid: 'paid',
    change: 'change',
    cents: 'with cents',
    area: 'Area (squares)',
    around: 'Perimeter (square sides)',
    corner: 'with a corner missing',
    nearest: 'rounded to',
    hands: (short, long) => `Clock: the short hand is ${short}, the long hand is ${long}.`,
    on: (n) => `on the ${n}`,
    between: (a, b) => `between ${a} and ${b}`,
    marksAfter: (marks, n) => `${marks} ${marks === 1 ? 'mark' : 'marks'} after the ${n}`,
    dotRows: 'Filled dots in each row',
    squareRows: 'Squares in each row, from the top',
    place: (row, column) => `row ${row}, column ${column}:`,
  },
  fr: {
    upTo: (n) => `jusqu’à ${n}`,
    gaps: 'à trous',
    rows: (n) => `${n} étages`,
    mixed: 'mélange',
    plus: 'Additions',
    minus: 'Soustractions',
    table: (n) => `table de ${n}`,
    sums: 'calculer d’abord, comparer ensuite',
    clock: ['heures et demi-heures', 'quarts d’heure', 'de 5 en 5 minutes', 'à la minute près'],
    time: (hour, minute, gap) => `${gap(hour)} h ${gap(String(minute).padStart(2, '0'))}`,
    times: '×',
    divide: ':',
    rest: 'reste',
    hundred: ['croix', 'formes variées', 'grands morceaux'],
    price: 'prix',
    paid: 'payé',
    change: 'à rendre',
    cents: 'avec des centimes',
    area: 'Aire (carreaux)',
    around: 'Périmètre (côtés de carreau)',
    corner: 'avec un coin en moins',
    nearest: 'arrondi à',
    hands: (short, long) =>
      `Horloge : la petite aiguille est ${short}, la grande aiguille est ${long}.`,
    on: (n) => `sur le ${n}`,
    between: (a, b) => `entre ${a} et ${b}`,
    marksAfter: (marks, n) => `${marks} ${marks === 1 ? 'trait' : 'traits'} après le ${n}`,
    dotRows: 'Points pleins dans chaque rangée',
    squareRows: 'Carreaux dans chaque rangée, de haut en bas',
    place: (row, column) => `ligne ${row}, colonne ${column} :`,
  },
  es: {
    upTo: (n) => `hasta ${n}`,
    gaps: 'con huecos',
    rows: (n) => `${n} pisos`,
    mixed: 'mezcladas',
    plus: 'Sumas',
    minus: 'Restas',
    table: (n) => `tabla del ${n}`,
    sums: 'primero calcula, luego compara',
    clock: ['en punto y y media', 'cuartos de hora', 'de 5 en 5 minutos', 'al minuto'],
    time: digital,
    times: '×',
    divide: ':',
    rest: 'resto',
    hundred: ['cruces', 'formas variadas', 'piezas grandes'],
    price: 'precio',
    paid: 'pagado',
    change: 'cambio',
    cents: 'con céntimos',
    area: 'Área (cuadritos)',
    around: 'Perímetro (lados de cuadrito)',
    corner: 'sin una esquina',
    nearest: 'redondeado a',
    hands: (short, long) => `Reloj: la aguja corta está ${short} y la aguja larga está ${long}.`,
    on: (n) => `en el ${n}`,
    between: (a, b) => `entre el ${a} y el ${b}`,
    marksAfter: (marks, n) => `${marks} ${marks === 1 ? 'rayita' : 'rayitas'} después del ${n}`,
    dotRows: 'Puntos llenos en cada fila',
    squareRows: 'Cuadritos en cada fila, de arriba abajo',
    place: (row, column) => `fila ${row}, columna ${column}:`,
  },
};

interface Level {
  readonly name: (words: SheetWords) => string;
  readonly draw: Draw;
  readonly count: number;
}

const int = (random: Random, from: number, to: number) =>
  from + Math.floor(random() * (to - from + 1));
const pick = <T>(random: Random, items: readonly T[]): T => items[int(random, 0, items.length - 1)];

function shuffled<T>(random: Random, items: readonly T[]): T[] {
  const left = [...items];
  return items.map(() => left.splice(int(random, 0, left.length - 1), 1)[0]);
}

/** A small seeded generator (mulberry32): the solutions are drawn again from the sheet's seed. */
export function seeded(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---- Number walls ---- */

/** Rows from the bottom up; every brick is the sum of the two below it. */
export function wall(bottom: readonly number[]): number[][] {
  const rows = [[...bottom]];
  while (rows.at(-1)!.length > 1) {
    const below = rows.at(-1)!;
    rows.push(below.slice(1).map((right, i) => below[i] + right));
  }
  return rows;
}

/** Whether every brick follows from the shown ones, one brick at a time. */
export function solvable(shown: readonly (readonly boolean[])[]): boolean {
  const known = shown.map((row) => [...row]);
  for (let changed = true; changed;) {
    changed = false;
    for (let row = 1; row < known.length; row++)
      for (let i = 0; i < known[row].length; i++) {
        const three = [known[row][i], known[row - 1][i], known[row - 1][i + 1]];
        if (three.filter(Boolean).length !== 2) continue;
        known[row][i] = known[row - 1][i] = known[row - 1][i + 1] = true;
        changed = true;
      }
  }
  return known.every((row) => row.every(Boolean));
}

function drawWall(size: number, max: number, extra: number | null): Draw {
  return (random, gap) => {
    let rows: number[][];
    do {
      rows = wall(Array.from({ length: size }, () => int(random, 1, Math.ceil(max / size))));
    } while (rows.at(-1)![0] > max || rows.at(-1)![0] < max / 3);
    let shown = rows.map((row, height) => row.map(() => height === 0));
    if (extra !== null) {
      do {
        shown = rows.map((row) => row.map(() => true));
        const bricks = rows.flatMap((row, height) => row.map((_, i) => [height, i] as const));
        let left = bricks.length;
        for (const [height, i] of shuffled(random, bricks)) {
          if (left === size + extra) break;
          shown[height][i] = false;
          if (solvable(shown)) left--;
          else shown[height][i] = true;
        }
      } while (shown[0].every(Boolean));
    }
    return `<div class="wall">${rows
      .map(
        (row, height) =>
          `<div>${row
            .map((n, i) => `<span class="brick">${shown[height][i] ? n : gap(n)}</span>`)
            .join('')}</div>`,
      )
      .reverse()
      .join('')}</div>`;
  };
}

/* ---- Sums ---- */

const bond =
  (total: number, step = 1): Draw =>
  (random, gap) => {
    const a = int(random, total === 100 && step === 1 ? 11 : 0, total / step) * step;
    const b = total - a;
    return random() < 0.7 ? `${a} + ${gap(b)} = ${total}` : `${gap(a)} + ${b} = ${total}`;
  };

const crossing =
  (minus: boolean, tens: number): Draw =>
  (random, gap) => {
    const ten = int(random, 1, tens) * 10;
    const ones = minus ? int(random, 1, 8) : int(random, 2, 9);
    // Up to the ten first (or back to it), then the rest.
    const first = minus ? ones : 10 - ones;
    const second = int(random, first + 1, 9);
    const start = minus ? ten + ones : ten - 10 + ones;
    const sign = minus ? '−' : '+';
    const end = minus ? start - second : start + second;
    return `${start} ${sign} ${second} = ${start} ${sign} ${gap(first)} ${sign} ${gap(second - first)} = ${gap(end)}`;
  };

const table =
  (tables: readonly number[]): Draw =>
  (random, gap, words) => {
    const b = pick(random, tables);
    const a = int(random, 1, 10);
    return random() < 0.7
      ? `${a} ${words.times} ${b} = ${gap(a * b)}`
      : `${gap(a)} ${words.times} ${b} = ${a * b}`;
  };

const remainder =
  (divisors: readonly number[]): Draw =>
  (random, gap, words) => {
    const by = pick(random, divisors);
    const times = int(random, 1, 9);
    const rest = random() < 0.12 ? 0 : int(random, 1, by - 1);
    return `${times * by + rest} ${words.divide} ${by} = ${gap(times)} ${words.rest} ${gap(rest)}`;
  };

const compare =
  (max: number, sums: boolean): Draw =>
  (random, gap) => {
    const a = int(random, max / 10 + 1, max - 1);
    const near = [a, a + 1, a - 1, a + 10, a - 10, +[...String(a)].reverse().join('')];
    const b = pick(
      random,
      near.filter((n) => n > 0 && n <= max),
    );
    const sign = a > b ? '&gt;' : a < b ? '&lt;' : '=';
    const part = int(random, 1, a - 1);
    return `${sums ? `${a - part} + ${part}` : a} <span class="ring">${gap(sign)}</span> ${b}`;
  };

const change =
  (note: number, cents: boolean): Draw =>
  (random, gap, words) => {
    const price = cents ? int(random, 2, note * 10 - 1) * 10 : int(random, 1, note - 1) * 100;
    const comma = (amount: number) =>
      cents ? (amount / 100).toFixed(2).replace('.', ',') : String(amount / 100);
    return `<span>${words.price} <b>${comma(price)} €</b></span> <span>${words.paid} <b>${note} €</b></span> <span>${words.change} ${gap(comma(note * 100 - price))} €</span>`;
  };

const rounding =
  (max: number, units: readonly number[]): Draw =>
  (random, gap, words) => {
    let n: number;
    do n = int(random, units[0] + 1, max - 1);
    while (n % units[0] === 0);
    return `<b>${n}</b> ${units
      .map(
        (unit) =>
          `<span><small>${words.nearest} ${unit}</small> ${gap(Math.round(n / unit) * unit)}</span>`,
      )
      .join(' ')}`;
  };

/* ---- Pictures ---- */

const svg = (width: number, height: number, content: string, label: string) =>
  `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${label}">${content}</svg>`;

function clockFace(hour: number, minute: number, words: SheetWords): string {
  const at = (turn: number, r: number) =>
    [60 + r * Math.sin(turn * 2 * Math.PI), 60 - r * Math.cos(turn * 2 * Math.PI)].map((n) =>
      n.toFixed(1),
    );
  const line = (turn: number, from: number, to: number, width: number) => {
    const [[x1, y1], [x2, y2]] = [at(turn, from), at(turn, to)];
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${width}"/>`;
  };
  const ticks = Array.from({ length: 60 }, (_, i) =>
    line(i / 60, i % 5 ? 53 : 50, 56, i % 5 ? 0.7 : 2),
  ).join('');
  const numbers = Array.from({ length: 12 }, (_, i) => {
    const [x, y] = at((i + 1) / 12, 42);
    return `<text x="${x}" y="${y}">${i + 1}</text>`;
  }).join('');
  const nearby = Math.floor(minute / 5) || 12;
  const label = words.hands(
    minute ? words.between(hour, (hour % 12) + 1) : words.on(hour),
    minute % 5 ? words.marksAfter(minute % 5, nearby) : words.on(nearby),
  );
  return svg(
    120,
    120,
    `<g class="clock"><circle cx="60" cy="60" r="58"/>${ticks}${numbers}${line((hour + minute / 60) / 12, 0, 26, 5)}${line(minute / 60, 0, 46, 3)}<circle class="hub" cx="60" cy="60" r="3.5"/></g>`,
    label,
  );
}

const clock =
  (minutes: (random: Random) => number): Draw =>
  (random, gap, words) => {
    const hour = int(random, 1, 12);
    const minute = minutes(random);
    return `${clockFace(hour, minute, words)}<span>${words.time(hour, minute, gap)}</span>`;
  };

const frame = (dots: number, x: number, rows: number, size: number) =>
  Array.from({ length: rows * 10 }, (_, i) => {
    const [column, row] = rows === 1 ? [i % 5, Math.floor(i / 5)] : [i % 10, Math.floor(i / 10)];
    // A wider gap after five, both ways, so the fives can be seen.
    const cx = x + size * (column + 0.5) + (column > 4 ? size / 2 : 0);
    const cy = size * (row + 0.5) + (row > 4 ? size / 2 : 0) + 1;
    return `<circle class="${i < dots ? 'dot' : 'no-dot'}" cx="${cx}" cy="${cy}" r="${size * 0.38}"/>`;
  }).join('');

/** How many of `n` dots lie in each of the rows, filled one after the other. */
const inRows = (n: number, rows: number, size: number) =>
  Array.from({ length: rows }, (_, i) => Math.min(size, Math.max(0, n - i * size))).join(', ');

const dots =
  (frames: number): Draw =>
  (random, gap, words) => {
    const n = int(random, frames === 1 ? 1 : 11, frames * 10);
    const width = frames * 112;
    const picture =
      frame(Math.min(n, 10), 1, 1, 20) + (frames > 1 ? frame(n - 10, 113, 1, 20) : '');
    return `${svg(width, 42, picture, `${words.dotRows}: ${inRows(n, frames * 2, 5)}`)}<span>${gap(n)}</span>`;
  };

const hundredField: Draw = (random, gap, words) => {
  const n = int(random, 11, 99);
  return `${svg(150, 150, frame(n, 1, 10, 14), `${words.dotRows}: ${inRows(n, 10, 10)}`)}<span>${gap(n)}</span>`;
};

type Cell = readonly [row: number, column: number];
const SHAPES: readonly (readonly Cell[])[] = [
  [
    [0, 0],
    [0, 1],
    [0, 2],
  ],
  [
    [0, 0],
    [1, 0],
    [2, 0],
  ],
  [
    [0, 0],
    [1, 0],
    [2, 0],
    [2, 1],
  ],
  [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 1],
  ],
  [
    [0, 0],
    [0, 1],
    [1, 1],
    [1, 2],
  ],
  [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1],
  ],
];
const CROSS: readonly Cell[] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, 2],
  [2, 1],
];

function grown(random: Random, size: number): Cell[] {
  const cells: Cell[] = [[0, 0]];
  while (cells.length < size) {
    const [row, column] = pick(random, cells);
    const next = pick<Cell>(random, [
      [row, column + 1],
      [row + 1, column],
      [row, column - 1],
    ]);
    const columns = [...cells, next].map((cell) => cell[1]);
    const taken = cells.some((cell) => cell[0] === next[0] && cell[1] === next[1]);
    if (!taken && next[0] < 4 && Math.max(...columns) - Math.min(...columns) < 4) cells.push(next);
  }
  const left = Math.min(...cells.map((cell) => cell[1]));
  return cells.map(([row, column]) => [row, column - left]);
}

const cutOut =
  (shape: (random: Random) => readonly Cell[]): Draw =>
  (random, gap, words) => {
    const cells = shape(random);
    const rows = Math.max(...cells.map((cell) => cell[0])) + 1;
    const columns = Math.max(...cells.map((cell) => cell[1])) + 1;
    const top = int(random, 0, 10 - rows);
    const left = int(random, 0, 10 - columns);
    const given = int(random, 0, cells.length - 1);
    return `<div class="cut-out" style="grid-template-columns:repeat(${columns},2.3em)">${cells
      .map(([row, column], i) => {
        const n = (top + row) * 10 + left + column + 1;
        return `<span style="grid-area:${row + 1}/${column + 1}"><span class="vh">${words.place(row + 1, column + 1)}</span> ${i === given ? n : gap(n)}</span>`;
      })
      .join('')}</div>`;
  };

const area =
  (columns: number, rows: number, corner: boolean): Draw =>
  (random, gap, words) => {
    const width = int(random, corner ? 3 : 2, columns);
    const height = int(random, corner ? 3 : 2, rows);
    const [cutX, cutY] = corner ? [int(random, 1, width - 2), int(random, 1, height - 2)] : [0, 0];
    const cells: string[] = [];
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++)
        if (x < width - cutX || y >= cutY)
          cells.push(`<rect x="${x * 16 + 1}" y="${y * 16 + 1}" width="16" height="16"/>`);
    const label = `${words.squareRows}: ${Array.from({ length: height }, (_, y) => (y < cutY ? width - cutX : width)).join(', ')}`;
    return `${svg(width * 16 + 2, height * 16 + 2, `<g class="tiles">${cells.join('')}</g>`, label)}<span>${words.area} ${gap(cells.length)}</span><span>${words.around} ${gap(2 * (width + height))}</span>`;
  };

/* ---- The levels of each sheet ---- */

const level = (count: number, name: Level['name'], draw: Draw): Level => ({ count, name, draw });

export const SHEETS: Readonly<Record<SheetKind, readonly Level[]>> = {
  walls: [
    level(8, (w) => `${w.rows(3)}, ${w.upTo(20)}`, drawWall(3, 20, null)),
    level(8, (w) => `${w.rows(3)}, ${w.upTo(20)}, ${w.gaps}`, drawWall(3, 20, 1)),
    level(8, (w) => `${w.rows(3)}, ${w.upTo(100)}, ${w.gaps}`, drawWall(3, 100, 0)),
    level(6, (w) => `${w.rows(4)}, ${w.upTo(100)}`, drawWall(4, 100, null)),
    level(6, (w) => `${w.rows(4)}, ${w.upTo(100)}, ${w.gaps}`, drawWall(4, 100, 1)),
  ],
  bonds: [
    level(16, () => '7 + □ = 10', bond(10)),
    level(20, () => '13 + □ = 20', bond(20)),
    level(16, () => '30 + □ = 100', bond(100, 10)),
    level(20, () => '64 + □ = 100', bond(100)),
  ],
  crossing: [
    level(12, (w) => `${w.plus}, ${w.upTo(20)}`, crossing(false, 1)),
    level(12, (w) => `${w.minus}, ${w.upTo(20)}`, crossing(true, 1)),
    level(12, (w) => `${w.plus}, ${w.upTo(100)}`, crossing(false, 9)),
    level(12, (w) => `${w.minus}, ${w.upTo(100)}`, crossing(true, 9)),
  ],
  tables: [
    level(20, () => '2, 5, 10', table([2, 5, 10])),
    level(20, () => '3, 4', table([3, 4])),
    level(20, () => '6, 7, 8, 9', table([6, 7, 8, 9])),
    level(20, (w) => `1–10, ${w.mixed}`, table([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])),
    ...[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => level(16, (w) => w.table(n), table([n]))),
  ],
  compare: [
    level(20, (w) => w.upTo(20), compare(20, false)),
    level(20, (w) => w.upTo(100), compare(100, false)),
    level(20, (w) => w.upTo(1000), compare(1000, false)),
    level(20, (w) => w.sums, compare(20, true)),
  ],
  clock: [
    level(
      9,
      (w) => w.clock[0],
      clock((random) => pick(random, [0, 30])),
    ),
    level(
      9,
      (w) => w.clock[1],
      clock((random) => pick(random, [0, 15, 30, 45])),
    ),
    level(
      9,
      (w) => w.clock[2],
      clock((random) => int(random, 0, 11) * 5),
    ),
    level(
      9,
      (w) => w.clock[3],
      clock((random) => int(random, 1, 59)),
    ),
  ],
  remainder: [
    level(20, (w) => `${w.divide} 2, 5, 10`, remainder([2, 5, 10])),
    level(20, (w) => `${w.divide} 3, 4`, remainder([3, 4])),
    level(20, (w) => `${w.divide} 6, 7, 8, 9`, remainder([6, 7, 8, 9])),
    level(20, (w) => w.mixed, remainder([2, 3, 4, 5, 6, 7, 8, 9, 10])),
  ],
  hundred: [
    level(
      8,
      (w) => w.hundred[0],
      cutOut(() => CROSS),
    ),
    level(
      9,
      (w) => w.hundred[1],
      cutOut((random) => pick(random, SHAPES)),
    ),
    level(
      8,
      (w) => w.hundred[2],
      cutOut((random) => grown(random, int(random, 5, 7))),
    ),
  ],
  dots: [
    level(10, (w) => w.upTo(10), dots(1)),
    level(10, (w) => w.upTo(20), dots(2)),
    level(6, (w) => w.upTo(100), hundredField),
  ],
  money: [
    level(9, (w) => w.upTo(10), change(10, false)),
    level(12, (w) => w.upTo(20), change(20, false)),
    level(12, (w) => w.cents, change(10, true)),
  ],
  area: [
    level(6, (w) => w.upTo(20), area(5, 4, false)),
    level(6, (w) => w.upTo(48), area(8, 6, false)),
    level(6, (w) => w.corner, area(8, 6, true)),
  ],
  rounding: [
    level(16, (w) => `${w.upTo(100)} (10)`, rounding(100, [10])),
    level(12, (w) => `${w.upTo(1000)} (10, 100)`, rounding(1000, [10, 100])),
    level(12, (w) => `${w.upTo(10000)} (100, 1000)`, rounding(10000, [100, 1000])),
  ],
};

export function levelNames(kind: SheetKind, locale: SheetLocale): string[] {
  return SHEETS[kind].map(({ name }) => {
    const text = name(WORDS[locale]);
    return text[0].toUpperCase() + text.slice(1);
  });
}

/** The exercises of one sheet: the same seed always gives the same ones, solved or not. */
export function sheetHtml({ kind, level: index, seed, locale, solved }: SheetOptions): string {
  const { count, draw } = SHEETS[kind][index];
  const words = WORDS[locale];
  const random = seeded(seed);
  const gap: Gap = (answer) =>
    `<span class="gap">${solved ? answer : '<span class="vh">?</span>'}</span>`;
  const items = new Map<string, string>();
  // No exercise twice on a sheet. The unsolved text is what tells two of them apart.
  for (let tries = 0; items.size < count && tries < 2000; tries++) {
    const seenBy: string[] = [];
    const html = draw(random, (answer) => (seenBy.push(String(answer)), gap(answer)), words);
    const key = `${html.replace(/<span class="gap">.*?<\/span>(?:<\/span>)?/g, '_')}|${seenBy.join()}`;
    if (!items.has(key)) items.set(key, html);
  }
  return `<ol class="exercises is-${kind}">${[...items.values()].map((html) => `<li>${html}</li>`).join('')}</ol>`;
}

/* ---- In the browser ---- */

function start(form: HTMLFormElement) {
  const sheet = form.closest<HTMLElement>('.worksheet')!;
  const levels = form.elements.namedItem('level') as HTMLSelectElement;
  const answers = form.elements.namedItem('answers') as HTMLInputElement;
  const kind = form.dataset['kind'] as SheetKind;
  const locale = document.documentElement.lang as SheetLocale;
  let seed = Number(form.dataset['seed']);
  const draw = () => {
    for (const box of sheet.querySelectorAll<HTMLElement>('[data-solved]')) {
      const solved = box.dataset['solved'] === 'true';
      box.innerHTML = sheetHtml({ kind, level: levels.selectedIndex, seed, locale, solved });
    }
    sheet.querySelector('.sheet-level')!.textContent = levels.value;
    sheet.querySelector<HTMLElement>('.solutions')!.hidden = !answers.checked;
  };
  const fresh = () => {
    seed = Math.floor(Math.random() * 2 ** 31);
    draw();
  };
  levels.addEventListener('change', fresh);
  answers.addEventListener('change', draw);
  form.addEventListener('submit', (event) => event.preventDefault());
  form.querySelector('[data-new]')!.addEventListener('click', fresh);
  form.querySelector('[data-print]')!.addEventListener('click', () => window.print());
  form.hidden = false;
  // A browser that kept the choice over a reload shows the sheet that belongs to it.
  draw();
}

if (typeof document !== 'undefined')
  for (const form of document.querySelectorAll<HTMLFormElement>('form[data-kind]')) start(form);
