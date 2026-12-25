/**
 * The plants and animals of The Little Wilderness. The order is the order of the pictures on the sheet
 * (`public/images/wild-kinds.webp`), so new ones go at the end.
 */
export const KINDS = [
  'algae',
  'flea',
  'stickleback',
  'heron',
  'kingfisher',
  'grass',
  'grasshopper',
  'frog',
  'snake',
  'clover',
  'hare',
  'mouse',
  'fox',
  'owl',
  'oakleaf',
  'caterpillar',
  'tit',
  'sparrowhawk',
  'hazelnut',
  'squirrel',
  'marten',
  'krill',
  'herring',
  'gannet',
  'kelp',
  'urchin',
  'otter',
  'zebra',
  'gazelle',
  'lion',
  'penguin',
  'orca',
] as const;
export type KindId = (typeof KINDS)[number];

/**
 * Who eats what. Only food that is certain; plants eat nobody. Two kinds of which one *sometimes* eats
 * the other, without it being in here, must never meet in a task: an owl and a squirrel, a tit and a
 * hazelnut, an orca and a herring. `PLACES` keeps them apart.
 */
export const FOOD: Partial<Readonly<Record<KindId, readonly KindId[]>>> = {
  flea: ['algae'],
  stickleback: ['flea'],
  heron: ['stickleback'],
  kingfisher: ['stickleback'],
  grasshopper: ['grass'],
  frog: ['grasshopper'],
  snake: ['frog'],
  hare: ['clover'],
  mouse: ['clover'],
  fox: ['hare', 'mouse'],
  owl: ['mouse'],
  caterpillar: ['oakleaf'],
  tit: ['caterpillar'],
  sparrowhawk: ['tit'],
  squirrel: ['hazelnut'],
  marten: ['squirrel'],
  krill: ['algae'],
  herring: ['krill'],
  gannet: ['herring'],
  urchin: ['kelp'],
  otter: ['urchin'],
  zebra: ['grass'],
  gazelle: ['grass'],
  lion: ['zebra', 'gazelle'],
  penguin: ['krill'],
  orca: ['penguin'],
};
export const isPlant = (kind: KindId): boolean => !FOOD[kind];

export type LandId = 'pond' | 'meadow' | 'forest' | 'sea' | 'kelp' | 'savanna' | 'ice';
export const LANDS: readonly LandId[] = ['pond', 'meadow', 'forest', 'sea', 'kelp', 'savanna', 'ice']; // prettier-ignore

/** Who lives together somewhere: plants first, hunters last. */
export interface Place {
  readonly land: LandId;
  readonly kinds: readonly KindId[];
}
const place = (land: LandId, ...kinds: KindId[]): Place => ({ land, kinds });

/** One plant, and one that eats it. */
export const TWO: readonly Place[] = [
  place('meadow', 'clover', 'hare'),
  place('forest', 'hazelnut', 'squirrel'),
  place('kelp', 'kelp', 'urchin'),
  place('savanna', 'grass', 'zebra'),
];
export const THREE: readonly Place[] = [
  place('meadow', 'grass', 'grasshopper', 'frog'),
  place('pond', 'algae', 'flea', 'stickleback'),
  place('meadow', 'clover', 'hare', 'fox'),
  place('forest', 'hazelnut', 'squirrel', 'marten'),
  place('kelp', 'kelp', 'urchin', 'otter'),
  place('savanna', 'grass', 'zebra', 'lion'),
  place('forest', 'oakleaf', 'caterpillar', 'tit'),
  place('ice', 'algae', 'krill', 'penguin'),
];
export const FOUR: readonly Place[] = [
  place('pond', 'algae', 'flea', 'stickleback', 'heron'),
  place('meadow', 'grass', 'grasshopper', 'frog', 'snake'),
  place('forest', 'oakleaf', 'caterpillar', 'tit', 'sparrowhawk'),
  place('sea', 'algae', 'krill', 'herring', 'gannet'),
  place('ice', 'algae', 'krill', 'penguin', 'orca'),
];
/** Two that want the same food. */
export const SHARED: readonly Place[] = [
  place('meadow', 'clover', 'mouse', 'fox', 'owl'),
  place('savanna', 'grass', 'zebra', 'gazelle'),
  place('pond', 'algae', 'flea', 'stickleback', 'heron', 'kingfisher'),
];
/** One that finds food of two kinds. */
export const EITHER: readonly Place[] = [
  place('meadow', 'clover', 'hare', 'mouse', 'fox'),
  place('savanna', 'grass', 'zebra', 'gazelle', 'lion'),
];
/** Both at once. */
export const WEB: readonly Place[] = [
  place('meadow', 'clover', 'hare', 'mouse', 'fox', 'owl'),
];
export const PLACES: readonly Place[] = [...TWO, ...THREE, ...FOUR, ...SHARED, ...EITHER, ...WEB];

/** Somebody from quite another land, who eats nobody here and is eaten by nobody here. */
export const STRANGERS: Readonly<Record<LandId, readonly KindId[]>> = {
  pond: ['zebra', 'squirrel', 'urchin'],
  meadow: ['krill', 'urchin', 'penguin'],
  forest: ['krill', 'urchin', 'herring'],
  sea: ['zebra', 'squirrel', 'grasshopper'],
  kelp: ['zebra', 'squirrel', 'grasshopper'],
  savanna: ['krill', 'urchin', 'herring'],
  ice: ['zebra', 'squirrel', 'hare'],
};

/** What somebody can eat here. */
export const foodsHere = (kind: KindId, kinds: readonly KindId[]): readonly KindId[] =>
  (FOOD[kind] ?? []).filter((food) => kinds.includes(food));
export const eatersHere = (kind: KindId, kinds: readonly KindId[]): readonly KindId[] =>
  kinds.filter((eater) => FOOD[eater]?.includes(kind));
/** How far from the plants somebody eats: 0 is a plant. */
export function tierOf(kind: KindId, kinds: readonly KindId[]): number {
  const foods = foodsHere(kind, kinds);
  return foods.length ? 1 + Math.max(...foods.map((food) => tierOf(food, kinds))) : 0;
}
