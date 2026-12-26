/** What the child does: read a message, write one, set the wheel, or find out the key. */
export type Way = 'read' | 'write' | 'set' | 'crack';
export type Code = 'signs' | 'corners' | 'numbers' | 'sums' | 'jumps' | 'wheel';
/** What the child knows about where the wheel has to stand: a pair, the first letter, or nothing. */
export type Clue = 'pair' | 'first' | 'none';

/** One kind of message. */
export interface Kind {
  readonly way: Way;
  readonly code: Code;
  /** From the shortest to the longest word. */
  readonly long: readonly [from: number, to: number];
  /** So many letters, or signs, to pick from. */
  readonly picks?: number;
  readonly clue?: Clue;
  /** So many known words to crack the code with. */
  readonly known?: 1 | 2;
}
export interface AgentStage {
  readonly stage: number;
  /** The messages of a round. */
  readonly kinds: readonly Kind[];
}

const READ: Kind = { way: 'read', code: 'signs', long: [4, 6], picks: 9 };
const WRITE: Kind = { way: 'write', code: 'signs', long: [4, 6], picks: 9 };
const SUMS: Kind = { way: 'read', code: 'sums', long: [4, 6], picks: 9 };
const JUMPS: Kind = { way: 'read', code: 'jumps', long: [4, 6], picks: 9 };
const WHEEL: Kind = { way: 'read', code: 'wheel', long: [5, 7], picks: 10 };
const same = (count: number, kind: Kind): readonly Kind[] => Array<Kind>(count).fill(kind);
const PAIR: Kind = { way: 'set', code: 'wheel', long: [4, 6], clue: 'pair' };
const FIRST: Kind = { way: 'set', code: 'wheel', long: [4, 6], clue: 'first' };
const SPIN: Kind = { way: 'set', code: 'wheel', long: [4, 6], clue: 'none' };

export const agentStages: readonly AgentStage[] = [
  same(5, { way: 'read', code: 'signs', long: [3, 4], picks: 5 }),
  same(5, READ),
  same(5, { way: 'write', code: 'signs', long: [3, 5], picks: 8 }),
  [WRITE, READ, WRITE, READ, WRITE],
  same(5, { way: 'read', code: 'corners', long: [3, 5], picks: 8 }),
  same(5, { way: 'read', code: 'corners', long: [5, 7], picks: 10 }),
  same(5, { way: 'read', code: 'numbers', long: [3, 5], picks: 8 }),
  same(5, { way: 'read', code: 'sums', long: [3, 5], picks: 8 }),
  same(5, { way: 'read', code: 'jumps', long: [3, 5], picks: 8 }),
  [{ way: 'read', code: 'numbers', long: [5, 7], picks: 9 }, SUMS, JUMPS, SUMS, JUMPS],
  same(5, { way: 'read', code: 'wheel', long: [3, 5], picks: 8 }),
  same(5, WHEEL),
  same(5, PAIR),
  same(5, FIRST),
  same(5, SPIN),
  [PAIR, SPIN, WHEEL, FIRST, SPIN],
  same(4, { way: 'crack', code: 'signs', long: [3, 7], picks: 8, known: 1 }),
  same(4, { way: 'crack', code: 'signs', long: [4, 7], picks: 9, known: 2 }),
  same(4, { way: 'crack', code: 'signs', long: [6, 9], picks: 10, known: 2 }),
  [
    { way: 'read', code: 'corners', long: [4, 6], picks: 9 },
    JUMPS,
    FIRST,
    SPIN,
    { way: 'crack', code: 'signs', long: [5, 8], picks: 10, known: 2 },
  ],
].map((kinds, n) => ({ stage: n + 1, kinds: kinds as readonly Kind[] }));
export const agentStage = (id: string | null | undefined): AgentStage | undefined =>
  agentStages.find(({ stage }) => id === `agent-${stage}`);
