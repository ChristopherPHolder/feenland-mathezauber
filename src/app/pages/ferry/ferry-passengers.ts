/** Somebody special waits for the last ferry of every level, and then has a page in the album. */
export const PASSENGERS = [
  'captain',
  'cook',
  'artist',
  'diver',
  'sleeper',
  'gardener',
  'wizard',
  'queen',
  'pirate',
  'astronaut',
  'dancer',
  'skier',
  'detective',
  'grandma',
  'firefighter',
  'knight',
  'drummer',
  'postie',
  'beekeeper',
  'chick',
] as const;
export type PassengerId = (typeof PASSENGERS)[number];

export const isPassenger = (value: unknown): value is PassengerId =>
  PASSENGERS.includes(value as PassengerId);
/** Who waits at the end of the level with this number, which is not always its position. */
export const passengerOf = (stage: number): PassengerId =>
  PASSENGERS[(stage - 1) % PASSENGERS.length]!;
