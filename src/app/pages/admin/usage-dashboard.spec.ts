import { TestBed } from '@angular/core/testing';
import { Meta } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import type { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { mockAccountsFetch, type SentRequest } from '../../core/accounts/testing-fetch';
import { openRoute } from '../../testing/route-harness';
import { sampleReport } from './testing-report';
import { UsageRoute } from './usage-route';

type Answers = Parameters<typeof mockAccountsFetch>[0];

const owner = { id: 'owner', name: 'Owner', email: 'owner@example.test' };
const signedIn = { 'GET /api/auth/get-session': { body: { session: {}, user: owner } } };

function setUp(answers: Answers): SentRequest[] {
  const sent = mockAccountsFetch(answers);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        { path: 'admin/usage', component: UsageRoute },
        { path: '**', children: [] },
      ]),
    ],
  });
  return sent;
}

/** Lets the session check and the report fetch finish, then renders. */
async function flush(harness: RouterTestingHarness) {
  for (let round = 0; round < 6; round++) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    harness.fixture.detectChanges();
    await harness.fixture.whenStable();
  }
}

const page = (harness: RouterTestingHarness) => harness.routeNativeElement as HTMLElement;
const text = (element: Element | null | undefined) =>
  element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
const reports = (sent: SentRequest[]) =>
  sent.filter((request) => request.path.startsWith('/api/admin/usage')).map((r) => r.path);

describe('usage dashboard', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('asks a signed-out visitor to sign in and never asks for the numbers', async () => {
    const sent = setUp({ 'GET /api/auth/get-session': { body: null } });
    const harness = await openRoute('/admin/usage');
    await flush(harness);

    expect(text(page(harness).querySelector('h2'))).toBe('Sign in first');
    const link = page(harness).querySelector<HTMLAnchorElement>('a.button');
    expect(link?.getAttribute('href')).toBe('/account/sign-in?next=%2Fadmin%2Fusage');
    expect(reports(sent)).toEqual([]);
  });

  it('shows another account only that the page is not available', async () => {
    setUp({ ...signedIn, 'GET /api/admin/usage?days=7': { status: 404 } });
    const harness = await openRoute('/admin/usage');
    await flush(harness);

    expect(text(page(harness).querySelector('h2'))).toBe("This page isn't available");
    expect(page(harness).querySelector('app-stat-tiles')).toBeNull();
  });

  it('says when the Worker has no statistics token yet', async () => {
    setUp({ ...signedIn, 'GET /api/admin/usage?days=7': { status: 503 } });
    const harness = await openRoute('/admin/usage');
    await flush(harness);

    expect(text(page(harness).querySelector('h2'))).toBe("The statistics aren't connected yet");
  });

  it('shows the owner the week: highlights, tiles, games and accounts', async () => {
    const sent = setUp({ ...signedIn, 'GET /api/admin/usage?days=7': { body: sampleReport() } });
    const harness = await openRoute('/admin/usage');
    await flush(harness);
    const root = page(harness);

    expect(reports(sent)).toEqual(['/api/admin/usage?days=7']);
    expect(text(root.querySelector('[aria-labelledby="campaign-title"] tbody'))).toContain(
      'homeschool_quest',
    );
    expect(text(root.querySelector('.live'))).toBe(
      '2 visits in the last 30 minutes · 1 in a level',
    );
    expect(text(root.querySelector('.highlights li'))).toContain(
      '76 visits, up 52% on the 7 days before (50).',
    );
    const tiles = [...root.querySelectorAll('app-stat-tiles')[0].querySelectorAll('li')];
    expect(tiles).toHaveLength(5);
    expect(text(tiles[0].querySelector('.label'))).toBe('Unique visitors today');
    expect(text(tiles[0].querySelector('.value'))).toBe('14');
    expect(text(tiles[1])).toContain('Visits');
    expect(text(tiles[1])).toContain('76');
    const days = [...root.querySelectorAll('app-daily-chart tbody tr')].map((row) =>
      [...row.children].slice(0, 4).map(text),
    );
    // Before counting began there is a dash, never a zero.
    expect(days[0]).toEqual(['Mon 14 Dec', '–', '5', '0']);
    expect(days[6]).toEqual(['Sun 20 Dec', '14', '20', '1']);
    expect(text(root.querySelector('.readout'))).toContain('14 unique visitors');
    expect(text(tiles[4])).toContain('2 h 32 min');
    expect(text(root.querySelector('app-outcome-table tbody tr'))).toContain('19');
    expect(text(root.querySelector('[aria-labelledby="accounts-title"]'))).toContain(
      'Grown-up accounts',
    );
    expect(TestBed.inject(Meta).getTag('name="robots"')?.content).toBe('noindex, nofollow');
    expect(document.title).toBe('Usage · Scoluna');
  });

  it('asks for the chosen period', async () => {
    const sent = setUp({
      ...signedIn,
      'GET /api/admin/usage?days=7': { body: sampleReport() },
      'GET /api/admin/usage?days=30': { body: sampleReport({ days: 30 }) },
    });
    const harness = await openRoute('/admin/usage');
    await flush(harness);

    const thirty = [...page(harness).querySelectorAll<HTMLInputElement>('.periods input')].find(
      (input) => input.value === '30',
    );
    thirty!.click();
    await flush(harness);

    expect(reports(sent)).toEqual(['/api/admin/usage?days=7', '/api/admin/usage?days=30']);
    expect(thirty!.checked).toBe(true);
  });
});
