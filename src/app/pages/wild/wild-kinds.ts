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
  'bee',
  'thistle',
  'goldfinch',
  'hedgehog',
  'marmot',
  'eagle',
  'dormouse',
  'swallow',
  'cuckoo',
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
  sparrowhawk: ['tit', 'goldfinch'],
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
  goldfinch: ['thistle'],
  marmot: ['grass'],
  eagle: ['marmot'],
};
const PLANTS: ReadonlySet<KindId> = new Set(['algae', 'grass', 'clover', 'oakleaf', 'hazelnut', 'kelp', 'thistle']); // prettier-ignore
export const isPlant = (kind: KindId): boolean => PLANTS.has(kind);
/**
 * A bee eats nobody up: it flies from flower to flower, and only a flower that a bee has visited
 * makes seeds. One bee manages so many in a day.
 */
export const isBee = (kind: KindId): boolean => kind === 'bee';
export const FLOWERS = 3;

export type LandId = 'pond' | 'meadow' | 'forest' | 'sea' | 'kelp' | 'savanna' | 'ice' | 'alps';
export const LANDS: readonly LandId[] = ['pond', 'meadow', 'forest', 'sea', 'kelp', 'savanna', 'ice', 'alps']; // prettier-ignore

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
export const WEB: readonly Place[] = [place('meadow', 'clover', 'hare', 'mouse', 'fox', 'owl')];
/** High up in the mountains. */
export const ALPS: readonly Place[] = [place('alps', 'grass', 'marmot', 'eagle')];
/** Flowers that need bees. Nobody lives here who would eat a bee or dig out its nest. */
export const BEES: readonly Place[] = [
  place('meadow', 'clover', 'bee', 'hare'),
  place('meadow', 'thistle', 'bee', 'goldfinch'),
  place('meadow', 'clover', 'bee', 'hare', 'fox'),
  place('meadow', 'thistle', 'bee', 'goldfinch', 'sparrowhawk'),
];
export const PLACES: readonly Place[] = [...TWO, ...THREE, ...FOUR, ...SHARED, ...EITHER, ...WEB, ...ALPS, ...BEES]; // prettier-ignore

/** A chain in which one is missing, and who does not fit into the gap. */
export interface Gap extends Place {
  readonly gap: KindId;
  /** `below`: it does not eat what stands under the gap; `above`: nobody over the gap eats it. */
  readonly wrong: readonly (readonly [kind: KindId, why: 'below' | 'above'])[];
}
const gap = (
  { land, kinds }: Place,
  missing: KindId,
  below: readonly KindId[],
  above: readonly KindId[] = [],
): Gap => ({
  land,
  kinds,
  gap: missing,
  wrong: [
    ...below.map((kind) => [kind, 'below'] as const),
    ...above.map((kind) => [kind, 'above'] as const),
  ],
});
const chainOf = (...kinds: readonly KindId[]): Place =>
  [...THREE, ...FOUR, ...ALPS].find((one) => one.kinds.join() === kinds.join())!;
/** The tempting ones fit on one side: a frog is eaten by martens, but it eats no nuts. */
export const GAPS_3: readonly Gap[] = [
  gap(chainOf('grass', 'zebra', 'lion'), 'zebra', ['frog'], ['grasshopper', 'caterpillar']),
  gap(chainOf('hazelnut', 'squirrel', 'marten'), 'squirrel', ['frog', 'snake'], ['zebra']),
  gap(chainOf('kelp', 'urchin', 'otter'), 'urchin', ['frog', 'squirrel'], ['hare']),
  gap(chainOf('grass', 'marmot', 'eagle'), 'marmot', ['snake', 'frog'], ['grasshopper']),
  gap(chainOf('algae', 'krill', 'penguin'), 'krill', ['mouse'], ['caterpillar', 'zebra']),
];
const [POND, MEADOW, OAK, SEA, ICE] = FOUR as readonly [Place, Place, Place, Place, Place];
export const GAPS_4: readonly Gap[] = [
  gap(POND, 'flea', ['mouse', 'owl'], ['urchin']),
  gap(POND, 'stickleback', ['mouse', 'squirrel', 'snake']),
  gap(MEADOW, 'grasshopper', ['otter'], ['zebra', 'hare']),
  gap(MEADOW, 'frog', ['hare', 'zebra', 'gazelle']),
  gap(MEADOW, 'snake', ['hare', 'zebra', 'tit']),
  gap(OAK, 'caterpillar', ['fox'], ['zebra', 'hare']),
  gap(OAK, 'tit', ['hare', 'zebra', 'gazelle']),
  gap(SEA, 'krill', ['otter'], ['zebra', 'caterpillar']),
  gap(SEA, 'herring', ['mouse', 'otter'], ['penguin']),
  gap(ICE, 'krill', ['otter'], ['caterpillar', 'hare']),
  gap(ICE, 'penguin', ['otter', 'heron', 'zebra']),
];

/** When it gets cold: who flies to the south, who sleeps until spring; the others stay awake. */
export interface Winter extends Place {
  readonly flies: readonly KindId[];
  readonly sleeps: readonly KindId[];
}
const winter = (
  land: LandId,
  flies: readonly KindId[],
  sleeps: readonly KindId[],
  stays: readonly KindId[],
): Winter => ({ land, kinds: [...flies, ...sleeps, ...stays], flies, sleeps });
/**
 * Only what is certain: a squirrel sleeps a lot and yet gets up, a frog goes stiff, and some tits
 * leave and some stay. None of them is in here.
 */
export const WINTERS_4: readonly Winter[] = [
  winter('meadow', ['swallow'], ['hedgehog'], ['hare', 'fox']),
  winter('forest', ['cuckoo'], ['dormouse'], ['marten', 'fox']),
  winter('alps', ['cuckoo'], ['marmot'], ['eagle', 'hare']),
];
export const WINTERS_5: readonly Winter[] = [
  winter('meadow', ['swallow', 'cuckoo'], ['hedgehog'], ['owl', 'hare']),
  winter('forest', ['cuckoo'], ['dormouse', 'hedgehog'], ['marten', 'fox']),
];

/** Somebody from quite another land, who eats nobody here and is eaten by nobody here. */
export const STRANGERS: Readonly<Record<LandId, readonly KindId[]>> = {
  pond: ['zebra', 'squirrel', 'urchin'],
  meadow: ['krill', 'urchin', 'penguin'],
  forest: ['krill', 'urchin', 'herring'],
  sea: ['zebra', 'squirrel', 'grasshopper'],
  kelp: ['zebra', 'squirrel', 'grasshopper'],
  savanna: ['krill', 'urchin', 'herring'],
  ice: ['zebra', 'squirrel', 'hare'],
  alps: ['krill', 'urchin', 'herring'],
};

/** What somebody can eat here. */
export const foodsHere = (kind: KindId, kinds: readonly KindId[]): readonly KindId[] =>
  (FOOD[kind] ?? []).filter((food) => kinds.includes(food));
export const eatersHere = (kind: KindId, kinds: readonly KindId[]): readonly KindId[] =>
  kinds.filter((eater) => FOOD[eater]?.includes(kind));
/** How far from the plants somebody eats: 0 is a plant. */
export function tierOf(kind: KindId, kinds: readonly KindId[]): number {
  if (isBee(kind)) return 1;
  const foods = foodsHere(kind, kinds);
  return foods.length ? 1 + Math.max(...foods.map((food) => tierOf(food, kinds))) : 0;
}
