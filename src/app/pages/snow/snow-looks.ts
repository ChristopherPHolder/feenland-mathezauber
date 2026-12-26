/** The colours of the snowfield: one table for the 3D world, the flat scene and the cards. */
export const INK = '#2a3350';
export const SKY = { high: '#7fc0f2', low: '#ffe3ea' } as const;
export const HILLS = {
  rock: '#8ea6cf',
  shade: '#7590bd',
  cap: '#ffffff',
  far: '#cfe0f4',
  near: '#e4eefb',
} as const;
export const SNOW = {
  ground: '#edf4fd',
  crust: '#ffffff',
  edge: '#c3d6ee',
  /** Down in a hole. */
  hole: '#9db6d8',
  deep: '#86a2ca',
  path: '#d9e6f6',
  line: '#4a7fc4',
} as const;
export const PINE = { dark: '#2f7a62', light: '#3f9676', trunk: '#8a5c34' } as const;
/** The child's team is red, the fox's is blue. */
export const TEAM = { me: '#e03e52', fox: '#2f6fd0' } as const;
export const LIGHT = { help: '#ffb300', mark: '#e03e52', cursor: '#7ea6dd' } as const;
/** The numbers at the edge, a row that is all found, and how often the dog barked. */
export const EDGE = {
  plain: '#2a5a94',
  full: '#2b7458',
  none: '#61789a',
  bark: '#fff1b8',
} as const;
export const ICE = { deep: '#6fb7e0', light: '#a9dcf5' } as const;
export const PLATE = { plain: '#ffffff', look: '#ffd84a', picked: '#ffd1da' } as const;
export const WOOD = '#a86f3f';
export const DARK_WOOD = '#7d4f2b';
export const ROPE = '#e0a53a';
export const ARROW = '#c2410c';
