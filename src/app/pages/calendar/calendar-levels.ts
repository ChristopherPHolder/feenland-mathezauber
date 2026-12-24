import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

/** The film a level shows on its card and behind "?". */
export type DemoKind =
  | 'near'
  | 'days'
  | 'weeks'
  | 'next'
  | 'nth'
  | 'three'
  | 'long'
  | 'door'
  | 'weekday'
  | 'nthDay'
  | 'sleeps'
  | 'over'
  | 'fake';

/**
 * What the catalog knows about a level. Its visitors and their questions are made in
 * `calendar-tasks.ts`, so the first bundle does not carry them.
 */
export interface CalendarCardInfo {
  readonly group: MessageKey;
  readonly example: string;
  readonly demo: DemoKind;
  readonly masteryStars?: 3;
}

export const CALENDAR_CARDS: readonly CalendarCardInfo[] = [
  { group: 'calWeek', example: '◀ ● ▶', demo: 'near' },
  { group: 'calWeek', example: '● + 3', demo: 'days' },
  { group: 'calWeek', example: '7 + 2', demo: 'weeks' },
  { group: 'calYear', example: '4 → 5', demo: 'next' },
  { group: 'calYear', example: '1 2 3 ?', demo: 'nth' },
  { group: 'calYear', example: '❄ ✿ ☀ ☂', demo: 'three' },
  { group: 'calYear', example: '30 / 31', demo: 'long' },
  { group: 'calPage', example: '17 ?', demo: 'door' },
  { group: 'calPage', example: '17 ↑ ?', demo: 'weekday' },
  { group: 'calPage', example: '9 + 7', demo: 'nthDay' },
  { group: 'calClever', example: '9 → 14', demo: 'sleeps' },
  { group: 'calClever', example: '30 → 2', demo: 'over' },
  { group: 'calClever', example: '30 · 31 · 32', demo: 'fake' },
  { group: 'calClever', example: '★ ★ ★', demo: 'sleeps', masteryStars: 3 },
];

export const TOTAL_STAGES = CALENDAR_CARDS.length;

export const calendarLevels: readonly Level[] = CALENDAR_CARDS.map((card, index) => ({
  id: `calendar-${index + 1}`,
  example: card.example,
  title: `calendar${index + 1}` as MessageKey,
  description: `calendar${index + 1}Help` as MessageKey,
  skills: ['calendar', card.demo],
  format: 'calendar',
  group: card.group,
}));
