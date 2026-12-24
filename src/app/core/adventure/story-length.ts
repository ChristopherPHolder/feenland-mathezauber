/**
 * The stories, in the order a child finds them; one page comes with every finished adventure. The
 * pictures and words live with the page that shows them (`src/app/pages/today`).
 */
export const STORIES = [
  { id: 'sleeping-moon', pages: 24 },
  { id: 'little-cloud', pages: 24 },
] as const;
export type StoryId = (typeof STORIES)[number]['id'];

/** Pages of all the stories together; the store counts through them. */
export const STORY_PAGES = STORIES.reduce((sum, { pages }) => sum + pages, 0);

/** Where a page stands: its story, its number in there, and the story's pages in the whole count. */
export interface StoryPlace {
  readonly id: StoryId;
  /** Counted from 1, within the story. */
  readonly page: number;
  readonly pages: number;
  /** The first and the last page of the story, in the count of all pages. */
  readonly first: number;
  readonly last: number;
}

export function storyPlaces(): readonly Omit<StoryPlace, 'page'>[] {
  let last = 0;
  return STORIES.map(({ id, pages }) => {
    const first = last + 1;
    last += pages;
    return { id, pages, first, last };
  });
}

/** `page` counts from 1 through all the stories. */
export function storyPlace(page: number): StoryPlace {
  const asked = Math.max(1, Math.min(STORY_PAGES, page));
  const story = storyPlaces().find(({ last }) => asked <= last)!;
  return { ...story, page: asked - story.first + 1 };
}
