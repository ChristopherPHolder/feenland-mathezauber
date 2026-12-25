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
] as const;
export type PassengerId = (typeof PASSENGERS)[number];

export const isPassenger = (value: unknown): value is PassengerId =>
  PASSENGERS.includes(value as PassengerId);
/** Who waits at the end of the level in this position, 1 to 14. */
export const passengerOf = (position: number): PassengerId =>
  PASSENGERS[(position - 1) % PASSENGERS.length]!;
