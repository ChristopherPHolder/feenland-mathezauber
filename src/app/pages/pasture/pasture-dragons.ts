import { dragonById, type Dragon, type DragonElement } from '../../core/dragons/dragons';
import { shuffle, type Random } from '../../core/random';
import type { PastureMessageKey } from './pasture-messages';

/** One dragon that wants a meadow: who it is, and how grown up. */
export interface Guest {
  readonly dragon: Dragon;
  readonly stage: number;
  readonly name: string;
}

const wild = (
  id: string,
  element: DragonElement,
  body: string,
  belly: string,
  wing: string,
  accent: string,
): Dragon => ({
  id: `wild-${id}`,
  element,
  starlight: false,
  body,
  belly,
  wing,
  accent,
  shell: belly,
  spots: body,
});

/** Little hill dragons. They come when too few of the child's own have hatched. */
export const WILD: readonly Dragon[] = [
  wild('pebble', 'cloud', '#8f9aa8', '#f1ede2', '#c3ccd6', '#5f6d7e'),
  wild('clover', 'leaf', '#4fb08a', '#e2f7dc', '#93dcae', '#246b50'),
  wild('acorn', 'leaf', '#c08a4a', '#fbe7c2', '#e4b878', '#7a4b1e'),
  wild('poppy', 'fire', '#e65a66', '#ffe0d2', '#ff9f8f', '#8e2438'),
  wild('thistle', 'star', '#a874cf', '#f7e6fb', '#d3aeea', '#5c2f86'),
  wild('maple', 'fire', '#e8953a', '#fff0c9', '#ffc872', '#a14a16'),
];
const WILD_NAMES: Readonly<Record<string, PastureMessageKey>> = {
  'wild-pebble': 'wildPebble',
  'wild-clover': 'wildClover',
  'wild-acorn': 'wildAcorn',
  'wild-poppy': 'wildPoppy',
  'wild-thistle': 'wildThistle',
  'wild-maple': 'wildMaple',
};
export const wildName = (dragon: Dragon): PastureMessageKey | undefined => WILD_NAMES[dragon.id];
export const wildById = (id: string): Dragon | undefined => WILD.find((dragon) => dragon.id === id);
/** Who lives in a saved meadow. */
export const dwellerOf = (id: string): Dragon => dragonById(id) ?? wildById(id) ?? WILD[0];

/**
 * Who comes in a round, `count` dragons in all: the child's own first, each once, then hill
 * dragons, then from the start again. Nobody comes twice in a row, and an own one gets the big order.
 */
export function castFor(own: readonly Dragon[], count: number, random: Random): readonly Dragon[] {
  const mine = shuffle(random, own);
  const star = mine[0];
  const rest = [...mine.slice(1), ...shuffle(random, WILD)];
  const before = Array.from({ length: count - 1 }, (_, n) => rest[n % rest.length]);
  return [...before, star ?? before[before.length - 2]];
}
