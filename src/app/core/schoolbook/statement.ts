import { Knowledge, minusKind, plusKind } from './knowledge';

/**
 * Reads a lesson question with its gap filled in and says whether it is true, independently of
 * the generator that wrote it. Questions use the castle's English form:
 *
 * - equations and chains: `6 × 5 = □ × 3`, `47 + 3 + 5 = □`, `Half of 46 = □`
 * - units, converted before comparing: `2 dm 8 cm = □ cm`, `45 c + □ c = 1 €`, `1 h = □ min`
 * - place value: `4 T 7 O = □`, `5 H 0 T 3 O = □` (hundreds, tens, ones)
 * - between: `12 < □ < 14`; rounding to tens: `47 ≈ □`
 * - number patterns: `54, 58, 62, □`
 * - ink blots, a hidden digit: `4□ + 23 = 70`
 */

interface Unit {
  readonly dimension: string;
  readonly factor: number;
}
const UNITS: Readonly<Record<string, Unit>> = {
  cm: { dimension: 'length', factor: 1 },
  dm: { dimension: 'length', factor: 10 },
  m: { dimension: 'length', factor: 100 },
  dag: { dimension: 'mass', factor: 1 },
  kg: { dimension: 'mass', factor: 100 },
  c: { dimension: 'money', factor: 1 },
  '€': { dimension: 'money', factor: 100 },
  s: { dimension: 'time', factor: 1 },
  min: { dimension: 'time', factor: 60 },
  h: { dimension: 'time', factor: 3600 },
  l: { dimension: 'volume', factor: 1 },
  // Place value: 4 T 7 O is 47, a plain number.
  H: { dimension: '', factor: 100 },
  T: { dimension: '', factor: 10 },
  O: { dimension: '', factor: 1 },
};

/** One worked step, in the smallest unit of its kind on screen: 1 m − 35 cm is 100 − 35. */
export interface Step {
  readonly op: '+' | '−' | '×' | '÷';
  readonly a: number;
  readonly b: number;
  readonly result: number;
}

export interface Reading {
  /** The filled-in statement is well formed and true. */
  readonly ok: boolean;
  readonly steps: readonly Step[];
  /** Every value written or reached, in the smallest unit on screen. */
  readonly values: readonly number[];
}

interface Quantity {
  readonly value: number;
  readonly dimension: string;
}

class Invalid extends Error {}

const TOKEN = /Half of|\d+|[A-Za-z€]+|[+−×÷=<>≈(),]/g;

/** Read a statement whose gap is already filled. */
export function read(statement: string): Reading {
  const steps: Step[] = [];
  const values: number[] = [];
  try {
    const tokens = statement.match(TOKEN) ?? [];
    if (tokens.join('').replace(/\s+/g, '') !== statement.replace(/\s+/g, '')) throw new Invalid();
    // The smallest unit of each kind on screen is the unit steps are counted in.
    const scale = new Map<string, number>();
    for (const token of tokens) {
      const unit = UNITS[token];
      if (unit?.dimension)
        scale.set(unit.dimension, Math.min(scale.get(unit.dimension) ?? Infinity, unit.factor));
    }
    const ok = judge(tokens, scale, steps, values);
    return { ok, steps, values };
  } catch {
    return { ok: false, steps, values };
  }
}

function judge(
  tokens: readonly string[],
  scale: ReadonlyMap<string, number>,
  steps: Step[],
  values: number[],
): boolean {
  if (tokens.includes(',')) {
    // A pattern: at least four numbers, the same step every time.
    const numbers = tokens.filter((token) => token !== ',').map(Number);
    if (numbers.some((n) => !Number.isInteger(n)) || numbers.length < 4) return false;
    if (tokens.length !== numbers.length * 2 - 1) return false;
    values.push(...numbers);
    const step = numbers[1]! - numbers[0]!;
    return step !== 0 && numbers.every((n, i) => i === 0 || n - numbers[i - 1]! === step);
  }
  const relation = tokens.find((token) => ['=', '<', '>', '≈'].includes(token));
  if (!relation) return false;
  if (tokens.some((token) => ['=', '<', '>', '≈'].includes(token) && token !== relation))
    return false;
  const sides: string[][] = [[]];
  for (const token of tokens) {
    if (token === relation) sides.push([]);
    else sides.at(-1)!.push(token);
  }
  const quantities = sides.map((side) => {
    const parser = new Parser(side, scale, steps, values);
    const result = parser.expression();
    if (!parser.done()) throw new Invalid();
    values.push(result.value);
    return result;
  });
  if (quantities.some((q) => q.dimension !== quantities[0]!.dimension)) return false;
  const v = quantities.map((q) => q.value);
  if (relation === '=') return v.every((value) => value === v[0]);
  if (relation === '<') return v.every((value, i) => i === 0 || v[i - 1]! < value);
  if (relation === '>') return v.every((value, i) => i === 0 || v[i - 1]! > value);
  // Rounding to the nearest ten, a five rounds up: 45 ≈ 50.
  return v.length === 2 && Math.floor((v[0]! + 5) / 10) * 10 === v[1];
}

class Parser {
  private index = 0;
  constructor(
    private readonly tokens: readonly string[],
    private readonly scale: ReadonlyMap<string, number>,
    private readonly steps: Step[],
    private readonly values: number[],
  ) {}
  done() {
    return this.index === this.tokens.length;
  }
  expression(): Quantity {
    let left = this.term();
    while (this.peek() === '+' || this.peek() === '−') {
      const op = this.next() as '+' | '−';
      const right = this.term();
      if (left.dimension !== right.dimension) throw new Invalid();
      const value = op === '+' ? left.value + right.value : left.value - right.value;
      this.record(op, left.value, right.value, value);
      left = { value, dimension: left.dimension };
    }
    return left;
  }
  private term(): Quantity {
    let left = this.factor();
    while (this.peek() === '×' || this.peek() === '÷') {
      const op = this.next() as '×' | '÷';
      const right = this.factor();
      let quantity: Quantity;
      if (op === '×') {
        if (left.dimension && right.dimension) throw new Invalid();
        quantity = {
          value: left.value * right.value,
          dimension: left.dimension || right.dimension,
        };
      } else {
        if (right.value === 0 || left.value % right.value !== 0) throw new Invalid();
        // 60 min ÷ 15 min is a plain number; 50 dag ÷ 2 stays in dag.
        if (right.dimension && right.dimension !== left.dimension) throw new Invalid();
        quantity = {
          value: left.value / right.value,
          dimension: right.dimension ? '' : left.dimension,
        };
      }
      this.record(op, left.value, right.value, quantity.value);
      left = quantity;
    }
    return left;
  }
  private factor(): Quantity {
    const token = this.next();
    if (token === 'Half of') {
      const whole = this.factor();
      if (whole.value % 2 !== 0) throw new Invalid();
      this.record('÷', whole.value, 2, whole.value / 2);
      return { value: whole.value / 2, dimension: whole.dimension };
    }
    if (token === '(') {
      const inner = this.expression();
      if (this.next() !== ')') throw new Invalid();
      return inner;
    }
    if (token === undefined || !/^\d+$/.test(token)) throw new Invalid();
    // A number, maybe with a unit, maybe followed by more: 2 dm 8 cm, 4 T 7 O.
    let total = null as Quantity | null;
    let current: string | undefined = token;
    let lastFactor = Infinity;
    while (current !== undefined && /^\d+$/.test(current)) {
      const number = Number(current);
      this.values.push(number);
      const unitName = this.peek();
      const unit = unitName !== undefined ? UNITS[unitName] : undefined;
      if (!unit) {
        if (total) throw new Invalid();
        return { value: number, dimension: '' };
      }
      this.next();
      // Bigger units first, each one once: 2 m 5 cm, never 5 cm 2 m.
      if (unit.factor >= lastFactor) throw new Invalid();
      if (total && total.dimension !== unit.dimension) throw new Invalid();
      lastFactor = unit.factor;
      const base = unit.dimension ? (this.scale.get(unit.dimension) ?? 1) : 1;
      if (unit.factor % base !== 0) throw new Invalid();
      const value = (number * unit.factor) / base;
      total = { value: (total?.value ?? 0) + value, dimension: unit.dimension };
      const following = this.peek();
      if (following === undefined || !/^\d+$/.test(following)) break;
      current = this.next();
    }
    if (!total) throw new Invalid();
    return total;
  }
  private record(op: Step['op'], a: number, b: number, result: number) {
    this.steps.push({ op, a, b, result });
    this.values.push(result);
  }
  private peek() {
    return this.tokens[this.index];
  }
  private next() {
    return this.tokens[this.index++];
  }
}

/** Fill the gap: `4□ + 23 = 70` with 7 is `47 + 23 = 70`. */
export function fill(text: string, answer: number): string {
  return text.replace('□', String(answer));
}

/** The question is true with its answer. */
export function isTrue(text: string, answer: number): boolean {
  return text.split('□').length === 2 && read(fill(text, answer)).ok;
}

/** Every whole number from 0 to `limit` that makes the question true. */
export function solutions(text: string, limit = 1000): number[] {
  const found: number[] = [];
  for (let n = 0; n <= limit; n++) if (isTrue(text, n)) found.push(n);
  return found;
}

/** Why a question asks more than the class has learnt, or an empty list when it fits. */
export function beyond(text: string, answer: number, known: Knowledge): string[] {
  const { ok, steps, values } = read(fill(text, answer));
  if (!ok) return ['not true'];
  const problems: string[] = [];
  for (const value of values)
    if (value < 0 || value > known.max || !Number.isInteger(value))
      problems.push(`${value} is outside 0–${known.max}`);
  // One step in the Hunderterfeld is known on its own: 49 + 1, 40 − 1, 47 + 10.
  const hundredStep = (b: number) => known.hundredSquare && (b === 1 || b === 10);
  for (const { op, a, b, result } of steps) {
    if (op === '+') {
      const kind = plusKind(a, b);
      if (!known.plus.includes(kind) && !hundredStep(b)) problems.push(`${a} + ${b} is ${kind}`);
    } else if (op === '−') {
      if (b > a) problems.push(`${a} − ${b} is negative`);
      else {
        const kind = minusKind(a, b);
        if (!known.minus.includes(kind) && !hundredStep(b)) problems.push(`${a} − ${b} is ${kind}`);
      }
    } else if (op === '×') {
      if (!timesFits(a, b, known)) problems.push(`${a} × ${b} is not a known fact`);
    } else if (!shareFits(a, b, result, known)) {
      problems.push(`${a} ÷ ${b} is not a known fact`);
    }
  }
  return problems;
}

function timesFits(a: number, b: number, known: Knowledge): boolean {
  const inTable = (row: number, other: number) => known.tables.includes(row) && other <= 10;
  if (inTable(a, b) || inTable(b, a)) return true;
  if (known.smallProducts && a * b <= 20 && a <= 10 && b <= 10) return true;
  if (known.doubling !== 'none' && (a === 2 || b === 2) && a * b <= 100) {
    const doubled = a === 2 ? b : a;
    if (known.doubling === 'all' || doubled % 10 <= 4) return true;
  }
  // 5 × 20 c and 2 × 50 c make a euro.
  if (known.coinsToEuro && a * b === 100 && (a === 20 || a === 50 || b === 20 || b === 50))
    return true;
  // 3 × 20 dag is 3 × 2 tens.
  if (known.tensProducts) {
    if (b % 10 === 0 && b > 10 && timesFits(a, b / 10, known)) return true;
    if (a % 10 === 0 && a > 10 && timesFits(a / 10, b, known)) return true;
  }
  return false;
}

function shareFits(whole: number, by: number, result: number, known: Knowledge): boolean {
  if (known.divisors.includes(by) && result <= 10) return true;
  // Halving: dividing by 2 beyond the table.
  if (by === 2) {
    if (known.halving === 'all') return true;
    if (known.halving === 'tens' && (whole <= 20 || whole % 10 === 0)) return true;
    if (known.halving === 'to20' && whole <= 20) return true;
  }
  if (known.smallShares && by >= 2 && by <= 4 && whole <= 12 && result <= 4) return true;
  if (known.tensProducts && whole % 10 === 0 && whole > 10)
    return shareFits(whole / 10, by, result / 10, known) && result % 10 === 0;
  return false;
}
