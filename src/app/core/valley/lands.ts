/**
 * What can grow in the Dragon Valley and who comes to live there. Ids are part of the save: never
 * rename one. Only plain data, because Home reads it too; names, pictures and models belong to the
 * page (`pages/valley`).
 */

/** Something the child buys with star seeds and plants on a patch. */
export interface ValleyThing {
  readonly id: string;
  /** Star seeds it costs. */
  readonly price: number;
}

/** A creature that moves in once everything it likes stands in the land. */
export interface ValleyCreature {
  readonly id: string;
  readonly likes: readonly string[];
}

export interface ValleyLand {
  readonly id: string;
  readonly things: readonly ValleyThing[];
  /** From the easiest to please to the hardest. */
  readonly creatures: readonly ValleyCreature[];
}

export const LANDS = [
  {
    id: 'meadow',
    things: [
      { id: 'flowers', price: 2 },
      { id: 'mushroom', price: 2 },
      { id: 'berries', price: 3 },
      { id: 'log', price: 3 },
      { id: 'lantern', price: 4 },
      { id: 'pond', price: 5 },
      { id: 'tree', price: 5 },
      { id: 'hive', price: 6 },
    ],
    creatures: [
      { id: 'bunny', likes: ['flowers', 'berries'] },
      { id: 'hedgehog', likes: ['mushroom', 'log'] },
      { id: 'duck', likes: ['pond', 'flowers'] },
      { id: 'mouse', likes: ['log', 'berries', 'mushroom'] },
      { id: 'squirrel', likes: ['tree', 'log'] },
      { id: 'frog', likes: ['pond', 'mushroom', 'log'] },
      { id: 'owl', likes: ['tree', 'lantern'] },
      { id: 'bear', likes: ['hive', 'tree', 'berries'] },
    ],
  },
  {
    id: 'lagoon',
    things: [
      { id: 'shells', price: 3 },
      { id: 'sandcastle', price: 3 },
      { id: 'parasol', price: 4 },
      { id: 'palm', price: 5 },
      { id: 'coral', price: 5 },
      { id: 'chest', price: 6 },
      { id: 'rowboat', price: 7 },
      { id: 'lighthouse', price: 8 },
    ],
    creatures: [
      { id: 'crab', likes: ['shells', 'sandcastle'] },
      { id: 'starfish', likes: ['shells', 'coral'] },
      { id: 'parrot', likes: ['palm', 'parasol'] },
      { id: 'turtle', likes: ['sandcastle', 'coral'] },
      { id: 'otter', likes: ['rowboat', 'shells'] },
      { id: 'flamingo', likes: ['palm', 'coral', 'parasol'] },
      { id: 'octopus', likes: ['chest', 'coral'] },
      { id: 'seal', likes: ['lighthouse', 'rowboat', 'parasol'] },
    ],
  },
  {
    id: 'snow',
    things: [
      { id: 'snowman', price: 3 },
      { id: 'sled', price: 4 },
      { id: 'campfire', price: 4 },
      { id: 'icerink', price: 5 },
      { id: 'fir', price: 6 },
      { id: 'icicles', price: 6 },
      { id: 'igloo', price: 8 },
      { id: 'cabin', price: 9 },
    ],
    creatures: [
      { id: 'penguin', likes: ['snowman', 'icerink'] },
      { id: 'fox', likes: ['sled', 'campfire'] },
      { id: 'raccoon', likes: ['campfire', 'fir'] },
      { id: 'reindeer', likes: ['fir', 'sled'] },
      { id: 'polarbear', likes: ['igloo', 'snowman'] },
      { id: 'badger', likes: ['cabin', 'campfire'] },
      { id: 'walrus', likes: ['icerink', 'icicles', 'snowman'] },
      { id: 'yeti', likes: ['cabin', 'icicles', 'igloo'] },
    ],
  },
  {
    id: 'cave',
    things: [
      { id: 'glowshroom', price: 4 },
      { id: 'moss', price: 4 },
      { id: 'torch', price: 5 },
      { id: 'crystals', price: 6 },
      { id: 'spring', price: 7 },
      { id: 'cart', price: 8 },
      { id: 'gemtree', price: 9 },
      { id: 'geode', price: 10 },
    ],
    creatures: [
      { id: 'snail', likes: ['moss', 'glowshroom'] },
      { id: 'mole', likes: ['torch', 'moss'] },
      { id: 'beetle', likes: ['crystals', 'glowshroom'] },
      { id: 'gecko', likes: ['spring', 'moss'] },
      { id: 'bat', likes: ['gemtree', 'torch'] },
      { id: 'spider', likes: ['cart', 'crystals'] },
      { id: 'glowworm', likes: ['geode', 'glowshroom', 'moss'] },
      { id: 'golem', likes: ['geode', 'cart', 'spring'] },
    ],
  },
  {
    id: 'sky',
    things: [
      { id: 'cloudflowers', price: 4 },
      { id: 'pinwheel', price: 5 },
      { id: 'starlamp', price: 6 },
      { id: 'cloudfall', price: 7 },
      { id: 'balloon', price: 8 },
      { id: 'moonswing', price: 9 },
      { id: 'belltower', price: 10 },
      { id: 'rainbow', price: 12 },
    ],
    creatures: [
      { id: 'lamb', likes: ['cloudflowers', 'pinwheel'] },
      { id: 'butterfly', likes: ['cloudflowers', 'cloudfall'] },
      { id: 'starling', likes: ['starlamp', 'moonswing'] },
      { id: 'wingcat', likes: ['moonswing', 'balloon'] },
      { id: 'phoenix', likes: ['starlamp', 'belltower'] },
      { id: 'griffin', likes: ['belltower', 'pinwheel', 'cloudfall'] },
      { id: 'moonbunny', likes: ['moonswing', 'starlamp', 'cloudflowers'] },
      { id: 'unicorn', likes: ['rainbow', 'cloudfall', 'balloon'] },
    ],
  },
] as const satisfies readonly ValleyLand[];

export type LandId = (typeof LANDS)[number]['id'];
export type ThingId = (typeof LANDS)[number]['things'][number]['id'];
export type CreatureId = (typeof LANDS)[number]['creatures'][number]['id'];

/** Every land has this many patches to plant. */
export const PATCHES = 10;

export const landOf = (id: LandId): ValleyLand => LANDS.find((land) => land.id === id)!;

const THINGS = new Map<string, { readonly price: number; readonly land: LandId }>(
  LANDS.flatMap((land) =>
    land.things.map(({ id, price }) => [id, { price, land: land.id }] as const),
  ),
);
export const isThing = (id: unknown): id is ThingId => typeof id === 'string' && THINGS.has(id);
export const priceOf = (id: ThingId): number => THINGS.get(id)!.price;
export const thingLand = (id: ThingId): LandId => THINGS.get(id)!.land;
