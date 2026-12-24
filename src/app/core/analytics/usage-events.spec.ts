import { anonymousPage, MAX_BATCH_EVENTS, parseUsageBatch } from './usage-events';

const batch = {
  visit: 'abc123def456',
  app: '1a2b3c4',
  locale: 'de',
  device: 'tablet',
  events: [
    { name: 'level_finish', game: 'crocodile', level: 'crocodile-3', stars: 2, seconds: 61.27 },
  ],
};

describe('Usage batches the Worker stores', () => {
  it('keeps a well-formed batch', () => {
    expect(parseUsageBatch(batch)).toEqual({
      ...batch,
      events: [
        {
          name: 'level_finish',
          page: undefined,
          game: 'crocodile',
          level: 'crocodile-3',
          detail: undefined,
          seconds: 61.3,
          stars: 2,
          count: undefined,
        },
      ],
    });
  });

  it('drops unknown events and fields, free text and out-of-range numbers', () => {
    const parsed = parseUsageBatch({
      ...batch,
      events: [
        { name: 'answer', level: 'crocodile-3' },
        { name: 'setting', detail: 'music:off', horse: 'Sternchen', ip: '203.0.113.9' },
        { name: 'page', page: '/adventure/Bob Smith' },
        { name: 'error', detail: 'TypeError: x is undefined\nat line 3' },
        { name: 'level_quit', seconds: 99_999, stars: 7, count: -4 },
      ],
    })!;
    expect(parsed.events.map((event) => event.name)).toEqual([
      'setting',
      'page',
      'error',
      'level_quit',
    ]);
    expect(parsed.events[0]).not.toHaveProperty('horse');
    expect(parsed.events[0]).not.toHaveProperty('ip');
    expect(parsed.events[1].page).toBeUndefined();
    expect(parsed.events[2].detail).toBeUndefined();
    expect(parsed.events[3]).toMatchObject({ seconds: 7_200, stars: 3, count: 0 });
  });

  it('never keeps the id of a child, a grown-up or a group, nor an invite code', () => {
    const id = '0b6f4f3e-5d1a-4c1e-9e2b-6a7d8c9e0f12';
    const pages = [
      [`/account/groups/${id}/kids/${id}`, '/account/groups/id/kids/id'],
      [`/account/groups/${id}/overview`, '/account/groups/id/overview'],
      ['/account/invite/k3v9x2m7q4', '/account/invite/id'],
      [`/admin/people/grown-ups/${id}`, '/admin/people/grown-ups/id'],
      ['/account/sign-in', '/account/sign-in'],
      ['/adventure/crocodile-3', '/adventure/crocodile-3'],
    ];
    const parsed = parseUsageBatch({
      ...batch,
      events: pages.map(([page]) => ({ name: 'page', page })),
    })!;
    expect(parsed.events.map((event) => event.page)).toEqual(pages.map(([, kept]) => kept));
    // The app cleans a path and the Worker cleans it again.
    for (const [, kept] of pages) expect(anonymousPage(kept)).toBe(kept);
  });

  it('rejects a batch without a visit, language or device', () => {
    expect(parseUsageBatch({ ...batch, visit: 'x' })).toBeNull();
    expect(parseUsageBatch({ ...batch, locale: 'it' })).toBeNull();
    expect(parseUsageBatch({ ...batch, device: 'watch' })).toBeNull();
    expect(parseUsageBatch('nonsense')).toBeNull();
  });

  it('caps the number of events in one batch', () => {
    const many = Array.from({ length: MAX_BATCH_EVENTS + 10 }, () => ({ name: 'page', page: '/' }));
    expect(parseUsageBatch({ ...batch, events: many })!.events).toHaveLength(MAX_BATCH_EVENTS);
  });
});
