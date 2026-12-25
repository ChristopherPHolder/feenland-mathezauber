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
