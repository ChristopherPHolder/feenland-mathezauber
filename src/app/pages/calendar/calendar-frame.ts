import type { Month } from './calendar-dates';
import type { Thing } from './calendar-scores';
import type { Answer, Board, Page, Visitor } from './calendar-tasks';

/** The names on the signs, in the child's language, so the scenes need to know none. */
export interface Signs {
  /** Monday to Sunday, in full, and short: empty where the names on top are gone. */
  readonly weekdays: readonly string[];
  readonly short: readonly string[];
  /** January to December; empty where a window has lost its sign. */
  readonly months: readonly string[];
  /** Over the page, empty where its name is gone, and where the next month begins. */
  readonly page: string;
  readonly next: string;
}

/** What jumped out of a wrong door, and where. */
export interface Slip {
  readonly at: Answer;
  readonly gag: number;
  /** Counts the slips, so the same door can fly open twice. */
  readonly nr: number;
}

/** Everything the two scenes draw. The game decides, they only show. */
export interface CalendarFrame {
  /** Changes with every new question: the board is set up afresh. */
  readonly task: number;
  readonly board: Board;
  readonly page: Page | null;
  readonly signs: Signs;
  /** The golden frame on the wheel. */
  readonly today: Answer | null;
  /** The window the question is about. */
  readonly asked: Answer | null;
  /** The pillow the counting starts from, and the present it goes to. */
  readonly start: Answer | null;
  readonly end: Answer | null;
  /** Doors that stay open because they are right. */
  readonly open: readonly Answer[];
  readonly tried: readonly Answer[];
  readonly slip: Slip | null;
  /** The way to the answer, once it is found. */
  readonly hops: readonly Answer[];
  /** What came out of the right door; undefined while there is none, null for a present. */
  readonly thing: Thing | null | undefined;
  readonly visitor: Visitor;
  readonly happy: boolean;
  /** 0 is wide awake, 1 sound asleep. */
  readonly doze: number;
  /** The time track lies across the top: the scene leaves it free. */
  readonly timed?: boolean;
  readonly golden: boolean;
  readonly feast: boolean;
  /** The season of the page's month: what the weather is like outside. */
  readonly month: Month | null;
  /** Counts right answers, for whatever celebrates them. */
  readonly cheers: number;
}
