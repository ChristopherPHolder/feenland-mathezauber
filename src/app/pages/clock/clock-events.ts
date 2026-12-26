/** What happens in the village, and the friend each event wins. */
export const EVENT_IDS = [
  'rooster',
  'bakery',
  'school',
  'market',
  'post',
  'lunch',
  'nap',
  'swim',
  'tea',
  'bath',
  'fireworks',
  'stars',
] as const;
export type EventId = (typeof EVENT_IDS)[number] | 'midnight';
