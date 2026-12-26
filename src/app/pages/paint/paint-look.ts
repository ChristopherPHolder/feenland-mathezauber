/** The colours of the colouring book: everything is paper and pencil until it has been painted. */
export const LOOK = {
  paper: '#e9e7e0',
  meadow: '#a5d977',
  lake: '#d5dde0',
  blue: '#7cc9ec',
  island: '#f1efe8',
  isle: '#b9e28c',
  shore: '#c9c6bc',
  road: '#ffffff',
  kerb: '#b4b1a8',
  plaza: '#fffdf6',
  pencil: '#8d8a84',
  ink: '#5b5870',
  ring: '#ff5f8f',
  shop: '#ffc21a',
  works: '#f07c1e',
} as const;

/** One truck paints all the colours of the rainbow, street by street. */
export const RAINBOW = [
  '#e8433f',
  '#f4792b',
  '#f9b233',
  '#c9cc2f',
  '#6fbf44',
  '#22ae78',
  '#1fb0b8',
  '#2f93e0',
  '#5a6fe0',
  '#9359d6',
  '#cf4fb8',
  '#ee5a8a',
] as const;
/** With two trucks everybody can see who has been where. */
export const WARM = ['#e8433f', '#f0622f', '#f4852b', '#f7a530', '#f9c23e'] as const;
export const COOL = ['#2f7fe0', '#2f9be0', '#1fb0b8', '#22ae9a', '#5a6fe0'] as const;

/** The colour of the `n`-th street that a truck paints. */
export function paintOf(n: number, truck: number, trucks: number): string {
  const all: readonly string[] = trucks < 2 ? RAINBOW : truck ? COOL : WARM;
  // To and fro through the colours of a truck, so neighbours always go together.
  const round = all.length * 2 - 2;
  const at = trucks < 2 ? n % all.length : n % round < all.length ? n % round : round - (n % round);
  return all[at]!;
}

/** The colours of the houses, walls and roofs. */
export const HOUSES = [
  ['#ffd98a', '#d8574f'],
  ['#f7b6c8', '#8a5bb8'],
  ['#a9dcf2', '#3f7fc4'],
  ['#fff0c4', '#4fa85c'],
  ['#ffc09a', '#a8442f'],
  ['#d9c6f2', '#e08a2c'],
  ['#c2ebc0', '#c94f7c'],
] as const;
