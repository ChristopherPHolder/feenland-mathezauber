import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vite-plus/test';
import { mockAccountsFetch } from '../../core/accounts/testing-fetch';
import { WORLD_CATALOG } from '../../core/catalog';
import { worlds } from '../../game-catalog';
import { openRoute } from '../../testing/route-harness';
import { accountRoutes } from './account-routes';

const anna = { id: 'u1', name: 'Anna', email: 'anna@example.com' };
const pick = (level: string, played = false) => ({
  level,
  played,
  until: '2026-12-31T09:00:00.000Z',
});
const LEO = '11111111-1111-4111-8111-111111111111';
const MIA = '22222222-2222-4222-8222-222222222222';

async function open(kids: unknown[], query = '') {
  localStorage.clear();
  const sent = mockAccountsFetch({
    'GET /api/auth/get-session': { body: { session: {}, user: anna } },
    'GET /api/groups/g1/practice': { body: { kids } },
    'PUT /api/groups/g1/practice': ({ body }) => ({
      body: {
        kids: (kids as { id: string }[]).map((kid) => ({
          ...kid,
          ...((body as { kids: Record<string, string[]> }).kids[kid.id] && {
            picks: (body as { kids: Record<string, string[]> }).kids[kid.id]!.map((id) => pick(id)),
          }),
        })),
      },
    }),
  });
  TestBed.configureTestingModule({
    providers: [
      provideRouter([...accountRoutes, { path: '**', children: [] }]),
      { provide: WORLD_CATALOG, useValue: worlds },
    ],
  });
  const harness = await openRoute(`/account/groups/g1/practice${query}`);
  await flush(harness);
  return { sent, harness, page: harness.routeNativeElement as HTMLElement };
}

async function flush(harness: RouterTestingHarness) {
  for (let round = 0; round < 6; round++) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    harness.fixture.detectChanges();
    await harness.fixture.whenStable();
  }
}
const words = (element: Element | null | undefined) =>
  element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

describe('Practise this week', () => {
  // The routes load the pages in `@defer`: compiling them on a busy machine can outlast one test.
  beforeAll(() => import('./account-page'), 60_000);
  afterEach(() => vi.unstubAllGlobals());

  const choose = async (harness: RouterTestingHarness, page: HTMLElement, source: string) => {
    const select = page.querySelector('select')!;
    select.value = source;
    select.dispatchEvent(new Event('change'));
    await flush(harness);
  };

  it('gives everyone a level and keeps what one kid has alone', async () => {
    const { sent, harness, page } = await open([
      { id: LEO, name: 'Leo', picks: [pick('mine-1')] },
      { id: MIA, name: 'Mia', picks: [] },
    ]);
    expect(words(page.querySelector('.chosen'))).toContain('Nothing picked yet.');
    await choose(harness, page, 'clock-tower');
    page.querySelectorAll<HTMLInputElement>('.levels input')[1]!.click();
    await flush(harness);
    expect(words(page.querySelector('.chosen h2'))).toBe('Picked: 1 of 6');
    page.querySelector<HTMLButtonElement>('.save-bar .primary')!.click();
    await flush(harness);
    const put = sent.find((request) => request.method === 'PUT');
    expect(put?.body).toEqual({ kids: { [LEO]: ['mine-1', 'clock-2'], [MIA]: ['clock-2'] } });
    expect(words(page.querySelector('.save-bar [role="status"]'))).toContain('Saved');
  });

  it('opens on the kid it was opened from, and shows what they played', async () => {
    const { sent, harness, page } = await open(
      [
        { id: LEO, name: 'Leo', picks: [] },
        { id: MIA, name: 'Mia', picks: [pick('zr2-31', true), pick('clock-2')] },
      ],
      `?kid=${MIA}`,
    );
    expect(words(page.querySelector('.who label:has(input:checked)'))).toBe('Mia');
    expect(page.querySelectorAll('.chosen li')).toHaveLength(2);
    expect(words(page.querySelector('.kids'))).toMatch(/Mia.*played.*still waiting, until/);
    page.querySelector<HTMLButtonElement>('.chosen .drop')!.click();
    await flush(harness);
    page.querySelector<HTMLButtonElement>('.save-bar .primary')!.click();
    await flush(harness);
    expect(sent.find((request) => request.method === 'PUT')?.body).toEqual({
      kids: { [MIA]: ['clock-2'] },
    });
  });

  it('keeps what is changed while a save is on its way', async () => {
    const { sent, harness, page } = await open([
      { id: MIA, name: 'Mia', picks: [pick('clock-1'), pick('clock-2'), pick('clock-3')] },
    ]);
    const save = page.querySelector<HTMLButtonElement>('.save-bar .primary')!;
    page.querySelector<HTMLButtonElement>('.chosen .drop')!.click();
    harness.fixture.detectChanges();
    save.click();
    harness.fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('.chosen .drop')!.click();
    await flush(harness);
    expect(page.querySelectorAll('.chosen li')).toHaveLength(1);
    expect(save.getAttribute('aria-disabled')).toBeNull();
    save.click();
    await flush(harness);
    const puts = sent.filter((request) => request.method === 'PUT').map(({ body }) => body);
    expect(puts).toEqual([
      { kids: { [MIA]: ['clock-2', 'clock-3'] } },
      { kids: { [MIA]: ['clock-3'] } },
    ]);
  });

  it('stops at six, and offers the school book by its pages', async () => {
    const six = ['clock-1', 'clock-2', 'clock-3', 'mine-1', 'mine-2', 'mine-3'];
    const { harness, page } = await open([
      { id: MIA, name: 'Mia', picks: six.map((id) => pick(id)) },
    ]);
    expect(page.querySelector('.who')).toBeNull();
    expect(words(page.querySelector('.save-bar [role="status"]'))).toContain('full week');
    await choose(harness, page, 'book-2');
    const boxes = [...page.querySelectorAll<HTMLInputElement>('.levels input')];
    expect(boxes.length).toBeGreaterThan(5);
    expect(boxes.every((box) => box.disabled)).toBe(true);
    expect(words(page.querySelector('.levels'))).toContain('Book p. 31');
    page.querySelector<HTMLButtonElement>('.chosen .drop')!.click();
    await flush(harness);
    expect(boxes.some((box) => box.disabled)).toBe(false);
  });

  it('says so when there are no kids yet', async () => {
    const { page } = await open([]);
    expect(words(page)).toContain('Add kids first');
  });
});
