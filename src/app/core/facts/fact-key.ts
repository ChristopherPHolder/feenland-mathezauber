/**
 * One name for a fact, however a game writes it. 7 × 8, 8 × 7 and "7 × 8 = □" are the same
 * fact, and a sum with a hidden number is the fact that finds it: 7 + □ = 12 asks 12 − 7.
 */
export type FactSign = '+' | '−' | '×' | '÷';
export const FACT_SIGNS: readonly FactSign[] = ['+', '−', '×', '÷'];

const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
/**
 * The rows and columns of each sky in the star chart: up to 10 + 10, 20 − 10, 10 × 10 and
 * 100 ÷ 10. Times 1 and sharing by 1 are left out: no game asks them, so they could never light.
 */
export const CHART_LINES: Readonly<Record<FactSign, readonly number[]>> = {
  '+': ALL,
  '−': ALL,
  '×': ALL.slice(1),
  '÷': ALL.slice(1),
};

const PLAIN = /^(\d+) ([+−×÷]) (\d+)$/;
const FIRST_HIDDEN = /^\? ([+−×÷]) (\d+) = (\d+)$/;
const SECOND_HIDDEN = /^(\d+) ([+−×÷]) \? = (\d+)$/;

/** The key of a fact given as two numbers and a sign; plus and times ignore the order. */
export function keyOf(a: number, sign: FactSign, b: number): string {
  const turned = (sign === '+' || sign === '×') && a > b;
  return turned ? `${b}${sign}${a}` : `${a}${sign}${b}`;
}

/**
 * The key of a question's text, as the castle ("7 + □ = 12"), the race ("half of 18") and the
 * duels ("7 + ? = 12") write it. A text that is no single sum is its own key.
 */
export function factKey(text: string): string {
  const sum = text
    .replaceAll('□', '?')
    .replace(/^half of \? = (\d+)$/i, '2 × $1')
    .replace(/^half of (\d+)/i, '$1 ÷ 2')
    .replace(/ = \?$/, '');
  const plain = PLAIN.exec(sum);
  if (plain) return keyOf(+plain[1], plain[2] as FactSign, +plain[3]);
  const first = FIRST_HIDDEN.exec(sum);
  if (first) {
    const [b, c] = [+first[2], +first[3]];
    if (first[1] === '+') return keyOf(c, '−', b);
    if (first[1] === '−') return keyOf(c, '+', b);
    if (first[1] === '×') return keyOf(c, '÷', b);
    return keyOf(c, '×', b);
  }
  const second = SECOND_HIDDEN.exec(sum);
  if (second) {
    const [a, c] = [+second[1], +second[3]];
    if (second[2] === '+' || second[2] === '−') return keyOf(c > a ? c : a, '−', c > a ? a : c);
    return second[2] === '×' ? keyOf(c, '÷', a) : keyOf(a, '÷', c);
  }
  return sum;
}

/** A place in one of the chart's four skies, on its `CHART_LINES`. */
export interface ChartPlace {
  readonly sign: FactSign;
  readonly row: number;
  readonly col: number;
}

/**
 * The fact at a place of the chart. Plus and times are the usual tables. Minus and sharing undo
 * them: row 7, column 5 is 12 − 5 = 7 and 35 ÷ 5 = 7, so the row is always what is left.
 */
export function factAt({ sign, row, col }: ChartPlace): {
  readonly a: number;
  readonly b: number;
  readonly answer: number;
} {
  switch (sign) {
    case '+':
      return { a: row, b: col, answer: row + col };
    case '×':
      return { a: row, b: col, answer: row * col };
    case '−':
      return { a: row + col, b: col, answer: row };
    case '÷':
      return { a: row * col, b: col, answer: row };
  }
}

export function keyAt(place: ChartPlace): string {
  const { a, b } = factAt(place);
  return keyOf(a, place.sign, b);
}

/** Every fact of the chart, per sky. Plus and times have fewer, since 3 + 4 and 4 + 3 are one. */
export const CHART_FACTS: Readonly<Record<FactSign, ReadonlySet<string>>> = {
  '+': skyFacts('+'),
  '−': skyFacts('−'),
  '×': skyFacts('×'),
  '÷': skyFacts('÷'),
};

function skyFacts(sign: FactSign): ReadonlySet<string> {
  const lines = CHART_LINES[sign];
  return new Set(lines.flatMap((row) => lines.map((col) => keyAt({ sign, row, col }))));
}

/** Is this one of the facts to know by heart, with a star of its own? */
export function isChartFact(key: string): boolean {
  return FACT_SIGNS.some((sign) => CHART_FACTS[sign].has(key));
}
