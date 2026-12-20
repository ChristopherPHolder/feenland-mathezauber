import worker, { browserFamily, isTestRun, type AnalyticsDataset } from './index';

const LIVE = 'https://fun-math.chris-holder.workers.dev';

function dataset() {
  const rows: Parameters<AnalyticsDataset['writeDataPoint']>[0][] = [];
  return { rows, USAGE: { writeDataPoint: (row) => rows.push(row) } satisfies AnalyticsDataset };
}

const body = JSON.stringify({
  visit: 'abc123def456',
  app: 'local',
  locale: 'en',
  device: 'phone',
  events: [
    { name: 'visit', page: '/', count: 0 },
    { name: 'level_open', game: 'crocodile', level: 'crocodile-2' },
  ],
});

function post(payload: string, headers: Record<string, string> = {}, origin = LIVE) {
  return new Request(`${origin}/api/events`, {
    method: 'POST',
    body: payload,
    headers: { 'User-Agent': 'Mozilla/5.0 (iPad) Version/18 Safari/605.1.15', ...headers },
  });
}

describe('The usage events endpoint', () => {
  it('stores one row per event with country and browser family, but no IP or user agent', async () => {
    const { rows, USAGE } = dataset();
    const request = Object.assign(post(body, { 'CF-Connecting-IP': '203.0.113.9' }), {
      cf: { country: 'AT' },
    });
    const response = await worker.fetch(request, { USAGE });
    expect(response.status).toBe(204);
    expect(rows).toHaveLength(2);
    expect(rows[1]).toEqual({
      indexes: ['level_open'],
      blobs: [
        'level_open',
        '',
        'crocodile',
        'crocodile-2',
        '',
        'abc123def456',
        'local',
        'en',
        'phone',
        'AT',
        'safari',
        'fun-math.chris-holder.workers.dev',
      ],
      doubles: [0, 0, 0],
    });
    expect(JSON.stringify(rows)).not.toContain('203.0.113.9');
    expect(JSON.stringify(rows)).not.toContain('Mozilla');
  });

  it('refuses other sites, other methods, garbage and oversized bodies', async () => {
    const { rows, USAGE } = dataset();
    const status = async (request: Request) => (await worker.fetch(request, { USAGE })).status;
    expect(await status(post(body, { Origin: 'https://elsewhere.example' }))).toBe(403);
    expect(await status(new Request(`${LIVE}/api/events`))).toBe(405);
    expect(await status(post('{not json'))).toBe(400);
    expect(await status(post('x'.repeat(20_000)))).toBe(413);
    expect(await status(new Request(`${LIVE}/api/other`))).toBe(404);
    expect(rows).toEqual([]);
  });

  it('counts Scoluna visits separately without setting a cookie', async () => {
    const { rows, USAGE } = dataset();
    const origin = 'https://scoluna.com';
    const request = post(body, { Origin: origin }, origin);
    const response = await worker.fetch(request, { USAGE });
    expect(response.status).toBe(204);
    expect(response.headers.has('Set-Cookie')).toBe(false);
    expect(rows.map((row) => row.blobs?.[11])).toEqual(['scoluna.com', 'scoluna.com']);
  });

  it('stores only validated visit tags in the five campaign columns', async () => {
    const { rows, USAGE } = dataset();
    const tags = {
      utm_source: 'facebook',
      utm_medium: 'social',
      utm_campaign: 'homeschool_quest',
      utm_content: 'a@example.org',
      utm_term: '123456789',
      fbclid: 'secret',
    };
    const payload = JSON.stringify({
      ...JSON.parse(body),
      events: [
        { name: 'visit', ...tags },
        { name: 'page', ...tags },
      ],
    });
    await worker.fetch(post(payload), { USAGE });
    expect(rows[0].blobs?.slice(12)).toEqual(['facebook', 'social', 'homeschool_quest', '', '']);
    expect(rows[1].blobs).toHaveLength(12);
  });

  it('names only the browser family', () => {
    expect(
      browserFamily('Mozilla/5.0 (Windows NT 10.0) Chrome/131.0 Safari/537.36 Edg/131.0'),
    ).toBe('edge');
    expect(browserFamily('Mozilla/5.0 (iPhone) CriOS/131.0 Mobile Safari/604.1')).toBe('chrome');
    expect(browserFamily('Mozilla/5.0 (X11; Linux) Gecko/20100101 Firefox/133.0')).toBe('firefox');
    expect(browserFamily(null)).toBe('other');
  });

  it('keeps nothing from test runs: other hosts, headless and Electron browsers, scripts', async () => {
    const { rows, USAGE } = dataset();
    const runs = [
      post(body, {
        'User-Agent':
          'Mozilla/5.0 (Macintosh) AppleWebKit/537.36 HeadlessChrome/131.0.0.0 Safari/537.36',
      }),
      post(body, {
        'User-Agent':
          'Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/138.0 Electron/37.2.0 Safari/537.36',
      }),
      post(body, { 'User-Agent': 'curl/8.7.1' }),
      post(body, { 'User-Agent': '' }),
      ...[
        'https://preview.scoluna.com',
        'http://localhost:4200',
        'http://192.168.1.20:4173',
        'https://3f2a1b-fun-math.chris-holder.workers.dev',
      ].map(
        (origin) =>
          new Request(`${origin}/api/events`, {
            method: 'POST',
            body,
            headers: { 'User-Agent': 'Mozilla/5.0 (iPad) Version/18 Safari/605.1.15' },
          }),
      ),
    ];
    for (const run of runs) expect((await worker.fetch(run, { USAGE })).status).toBe(204);
    expect(rows).toHaveLength(0);
  });

  it('counts every real browser on the live site', () => {
    for (const agent of [
      'Mozilla/5.0 (iPad; CPU OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Version/18.1 Mobile/15E148 Safari/604.1',
      'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
    ]) {
      expect(isTestRun(agent)).toBe(false);
    }
  });
});
