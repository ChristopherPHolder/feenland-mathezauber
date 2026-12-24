import type { Locale } from '../../core/messages';
import { type StoryId, storyPlace } from '../../core/adventure/story-length';
import { french } from '../../core/french';
import { LITTLE_CLOUD } from './little-cloud';
import { SLEEPING_MOON } from './sleeping-moon';

/** The pretty things the little cloud picked up, in the order it gives them back. */
export const CLOUD_THINGS = ['button', 'hand', 'crown', 'spoon', 'sock', 'horseshoe'] as const;
export type CloudThing = (typeof CLOUD_THINGS)[number];

/** Nimbo, the little cloud of the second story. */
export interface StoryCloud {
  /** How high it floats: 0 lies on the ground, 1 is over the hero's head, 2 is up in the sky. */
  readonly lift: number;
  /** How many things still stick in it (the last ones of `CLOUD_THINGS`). */
  readonly things: number;
  /** What hops out of it on this page, back to its owner. */
  readonly gives?: CloudThing | 'balloon';
  readonly balloon?: boolean;
  readonly look: 'happy' | 'worried';
  readonly grey?: boolean;
  readonly rain?: boolean;
}

/** What the picture of a page shows; `story-world.ts` builds it. */
export interface StoryScene {
  /** The place, by its landmark on the games map (or `sea` for open water). */
  readonly place: string;
  readonly sky: 'dusk' | 'night' | 'dawn' | 'day';
  /** Where the moon is: hidden while she sleeps, coming out of the sea, or up in the sky. */
  readonly moon?: 'sea' | 'low' | 'up';
  /** How many of the moon's lights float round the hero. */
  readonly lights: number;
  /** One more light, waiting in the picture to be found. */
  readonly find?: boolean;
  readonly whale?: boolean;
  readonly bubbles?: boolean;
  readonly cloud?: StoryCloud;
  readonly rainbow?: boolean;
  readonly mood?: 'cheer' | 'wave' | 'calm';
}

/** One page: its picture, and its words in every language. Written for this app. */
export interface StoryPage {
  readonly scene: StoryScene;
  readonly text: Readonly<Record<Locale, string>>;
}

/** Every story; the counts in `story-length.ts` must agree, and the spec checks it. */
export const STORY: Readonly<Record<StoryId, readonly StoryPage[]>> = {
  'sleeping-moon': SLEEPING_MOON,
  'little-cloud': LITTLE_CLOUD,
};

/** `page` counts from 1 through all the stories. */
export function storyPage(page: number): StoryPage {
  const place = storyPlace(page);
  const found = STORY[place.id][place.page - 1]!;
  return { ...found, text: { ...found.text, fr: french(found.text.fr) } };
}
