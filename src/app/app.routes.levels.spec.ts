import { UrlSegment, UrlSegmentGroup, type Route } from '@angular/router';
import { describe, expect, it } from 'vite-plus/test';
import { routes } from './app.routes';
import { worlds } from './game-catalog';

const all = (list: readonly Route[]): readonly Route[] =>
  list.flatMap((route) => [route, ...all(route.children ?? [])]);

/** Whether a route takes `/adventure/<id>` for itself. */
const takes = (route: Route, id: string) => {
  const segments = ['adventure', id].map((path) => new UrlSegment(path, {}));
  if (route.matcher) return !!route.matcher(segments, new UrlSegmentGroup(segments, {}), route);
  return route.path === `adventure/${id}`;
};

describe('level routes', () => {
  it('open every level of the catalog in its own game', () => {
    const levels = worlds
      .flatMap((world) => world.chapters)
      .flatMap((chapter) => chapter.levels.map((level) => ({ id: level.id, chapter: chapter.id })));
    expect(levels.length).toBeGreaterThan(250);
    const games = all(routes);
    const lost = levels.filter(({ id }) => !games.some((route) => takes(route, id)));
    expect(lost).toEqual([]);
  });
});
