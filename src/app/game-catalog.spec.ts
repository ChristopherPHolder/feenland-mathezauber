import { TestBed } from '@angular/core/testing';
import { Emblem } from '@feenland/ui';
import {
  emptyProgress,
  entryLevel,
  levelStars,
  levelState,
  nextLevel,
  parseProgress,
  World,
  WORLD_CATALOG,
} from './core/catalog';
import { worlds } from './game-catalog';
import { detectLocale } from './core/locale';
const everyLevel = worlds.flatMap((world) => world.chapters).flatMap((chapter) => chapter.levels);
describe('expanding-world foundations', () => {
  it('has at least twenty levels in every game', () => {
    const few = worlds
      .flatMap((world) => world.chapters)
      // The free wall is one level of its own; the forty others of Magic walls are in `friends-of-ten`.
      .filter(({ id, levels }) => id !== 'number-walls' && levels.length < 20)
      .map(({ id, levels }) => `${id}: ${levels.length}`);
    expect(few).toEqual([]);
  });
  it('recommends the first available level for a new player', () => {
    expect(nextLevel(worlds, emptyProgress)?.id).toBe('defend-fairy-castle');
  });
  it('keeps achievements when a caught-up catalog grows', () => {
    const progress = {
      version: 1 as const,
      mastered: everyLevel.map((level) => level.id),
      chapters: ['friends-of-ten'],
      explored: ['numbers'],
    };
    expect(nextLevel(worlds, progress)).toBeUndefined();
    const catalog: readonly World[] = [
      ...worlds,
      {
        ...worlds[0],
        id: 'new-world',
        chapters: [
          {
            id: 'new-chapter',
            title: 'numberWalls',
            emblem: '🧱',
            description: 'numberWallDescription',
            levels: [
              {
                id: 'new-level',
                title: 'numberWall',
                description: 'numberWallDescription',
                skills: [],
                format: 'number-wall',
              },
            ],
          },
        ],
      },
    ];
    expect(nextLevel(catalog, progress)?.id).toBe('new-level');
    expect(parseProgress(progress)).toEqual(progress);
  });
  it('keeps every level open and only marks played ones completed', () => {
    for (const level of everyLevel) expect(levelState(level, emptyProgress)).toBe('open');
    const level = everyLevel[0];
    expect(levelState(level, { ...emptyProgress, completed: [level.id] })).toBe('completed');
    expect(levelState(level, { ...emptyProgress, mastered: [level.id] })).toBe('completed');
    expect(levelStars(level, { ...emptyProgress, stars: { [level.id]: 2 } })).toBe(2);
    expect(levelStars(level, emptyProgress)).toBe(0);
    const chapter = worlds[0].chapters[1];
    expect(entryLevel(chapter, emptyProgress)?.id).toBe(chapter.levels[0].id);
    expect(entryLevel(chapter, { ...emptyProgress, mastered: [chapter.levels[0].id] })?.id).toBe(
      chapter.levels[1].id,
    );
    expect(
      entryLevel(chapter, { ...emptyProgress, mastered: chapter.levels.map((l) => l.id) })?.id,
    ).toBe(chapter.levels[0].id);
  });
  it('recovers invalid saves and retains unknown earned IDs', () => {
    expect(parseProgress(null)).toEqual(emptyProgress);
    expect(parseProgress({ version: 2 })).toEqual(emptyProgress);
    expect(
      parseProgress({
        version: 1,
        mastered: ['retired', 'retired', 1],
        chapters: null,
        explored: [],
      }),
    ).toEqual({ ...emptyProgress, mastered: ['retired'] });
  });
  it('detects regional language preferences with English fallback', () => {
    expect(detectLocale(['it-IT', 'de-AT', 'fr'])).toBe('de');
    expect(detectLocale(['es-MX'])).toBe('es');
    expect(detectLocale(['ja'])).toBe('en');
  });
});

describe('catalog emblems', () => {
  it('has a drawing for every game and world instead of its emoji', () => {
    const catalog = TestBed.inject(WORLD_CATALOG);
    const ids = catalog.flatMap((world) => [world.id, ...world.chapters.map((c) => c.id)]);
    expect(ids.length).toBe(worlds.length + worlds.flatMap((w) => w.chapters).length);
    for (const id of ids) {
      const fixture = TestBed.createComponent(Emblem);
      fixture.componentRef.setInput('id', id);
      fixture.componentRef.setInput('fallback', '❓');
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('svg[aria-hidden="true"]'), id).not.toBeNull();
      expect(el.textContent?.trim(), id).toBe('');
    }
  });
});
