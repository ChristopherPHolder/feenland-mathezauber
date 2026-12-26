import type { Locale } from '../../core/messages';
import { MONTHS, nextMonth, WEEKDAYS } from './calendar-dates';
import type { CalendarFrame, Signs } from './calendar-frame';
import { monthName, pageName, shortWeekday, weekdayName } from './calendar-names';
import {
  type Answer,
  dateAnswer,
  meaningOf,
  monthAnswer,
  type Page,
  type Task,
  weekdayAnswer,
} from './calendar-tasks';

/** How far a question has come. */
export interface Progress {
  /** Everything right that has been tapped so far. */
  readonly picked: readonly Answer[];
  readonly found: boolean;
}

/** The present on the day it is counted to; on a snowed over door it would tell where that is. */
function endOf({ end, kind, page }: Task): Answer | null {
  if (!end) return null;
  const at = dateAnswer(end);
  return kind === 'weekday' && page?.blank.includes(at) ? null : at;
}

/** The window of the month a date is in. */
const windowOf = (answer: Answer): Answer => {
  const meaning = meaningOf(answer);
  return meaning.is === 'date' ? monthAnswer(meaning.date.month) : answer;
};

/** The doors that stand open: what was found, or the door a card stands for. */
export function openDoors(task: Task, { picked, found }: Progress): readonly Answer[] {
  const { tap, kind, asked, end, month, right, hops } = task;
  if (kind === 'row') return picked.map(windowOf);
  if (!found) return picked;
  if (kind === 'startsOn') return [...picked, hops.at(-1)!.at];
  if (tap === 'heads') return end ? [...picked, dateAnswer(end)] : picked;
  if (tap !== 'cards') return picked;
  switch (kind) {
    case 'seasonNext':
    case 'howMany':
    case 'lostPage':
      return hops.map(({ at }) => at);
    case 'sleeps':
    case 'overSleeps':
    case 'named':
      return end ? [dateAnswer(end)] : [];
    case 'overDate':
      return right;
    default:
      return [monthAnswer(asked ?? month)];
  }
}

/** The end of the month is turned over once what comes after it is found. */
const pageNow = ({ page, kind }: Task, found: boolean): Page | null =>
  page && { ...page, turn: page.turn || (found && ['overDate', 'startsOn'].includes(kind)) };

/** The names in the scene; signs that are gone come back once the question is answered. */
function signsOf(locale: Locale, task: Task, page: Page | null, found: boolean): Signs {
  return {
    weekdays: WEEKDAYS.map((weekday) => weekdayName(locale, weekday)),
    short: WEEKDAYS.map((weekday) =>
      page?.headless && !found ? '' : shortWeekday(locale, weekday),
    ),
    months: MONTHS.map((month) =>
      task.unsigned.includes(month) && !found ? '' : monthName(locale, month),
    ),
    page: page && (found || !page.nameless) ? pageName(locale, page) : '',
    next: page ? pageName(locale, nextMonth(page)) : '',
  };
}

type FromTask =
  | 'board'
  | 'page'
  | 'signs'
  | 'today'
  | 'asked'
  | 'start'
  | 'end'
  | 'open'
  | 'hops'
  | 'visitor'
  | 'happy'
  | 'month';

/** Everything in a frame that follows from the question and how far it is. */
export function viewOf(
  locale: Locale,
  task: Task,
  progress: Progress,
): Pick<CalendarFrame, FromTask> {
  const { found } = progress;
  const page = pageNow(task, found);
  return {
    board: task.board,
    page,
    signs: signsOf(locale, task, page, found),
    today: task.today ? weekdayAnswer(task.today) : null,
    asked: task.asked ? monthAnswer(task.asked) : null,
    start: task.start ? dateAnswer(task.start) : null,
    end: endOf(task),
    open: openDoors(task, progress),
    hops: found ? task.hops.map(({ at }) => at) : [],
    visitor: task.visitor,
    happy: found,
    month: task.page?.month ?? null,
  };
}
