import {
  MAX_BATCH_BYTES,
  parseUsageBatch,
  USAGE_ENDPOINT,
  type UsageBatch,
} from '../app/core/analytics/usage-events';

/**
 * The app's Worker. Static files never reach it: `run_worker_first` in wrangler.jsonc sends only
 * `/api/*` here, so everything else is served as before.
 *
 * `POST /api/events` stores the app's anonymous usage events in Workers Analytics Engine
 * (docs/analytics.md). It keeps no IP address and no user agent: it adds only the country
 * Cloudflare already knows and the browser's family name.
 */

/** The part of Workers Analytics Engine this Worker uses. */
export interface AnalyticsDataset {
  writeDataPoint(point: {
    readonly indexes?: readonly string[];
    readonly blobs?: readonly (string | null)[];
    readonly doubles?: readonly number[];
  }): void;
}

export interface Env {
  readonly USAGE?: AnalyticsDataset;
}

type CloudflareRequest = Request & { readonly cf?: { readonly country?: unknown } };

/** Chrome, Safari, Firefox, Edge or other: enough to tell which engine an error came from. */
export function browserFamily(userAgent: string | null): string {
  const agent = userAgent ?? '';
  if (/Edg\//.test(agent)) return 'edge';
  if (/Firefox\/|FxiOS\//.test(agent)) return 'firefox';
  if (/Chrome\/|CriOS\//.test(agent)) return 'chrome';
  if (/Safari\//.test(agent)) return 'safari';
  return 'other';
}

/**
 * One row per event. Blobs, in order: event, page, game, level, detail, visit, app version,
 * language, device, country, browser. Doubles: seconds, stars, count.
 */
export function dataPoints(batch: UsageBatch, country: string, browser: string) {
  return batch.events.map((event) => ({
    indexes: [event.name],
    blobs: [
      event.name,
      event.page ?? '',
      event.game ?? '',
      event.level ?? '',
      event.detail ?? '',
      batch.visit,
      batch.app,
      batch.locale,
      batch.device,
      country,
      browser,
    ],
    doubles: [event.seconds ?? 0, event.stars ?? 0, event.count ?? 0],
  }));
}

export async function handleEvents(request: CloudflareRequest, env: Env): Promise<Response> {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  // Only the app itself posts here; another site's page cannot fill the dataset.
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return new Response(null, { status: 403 });
  const body = await request.text();
  if (body.length > MAX_BATCH_BYTES) return new Response(null, { status: 413 });
  let batch: UsageBatch | null;
  try {
    batch = parseUsageBatch(JSON.parse(body));
  } catch {
    batch = null;
  }
  if (!batch) return new Response(null, { status: 400 });
  const country = typeof request.cf?.country === 'string' ? request.cf.country : '';
  const browser = browserFamily(request.headers.get('User-Agent'));
  for (const point of dataPoints(batch, country, browser)) env.USAGE?.writeDataPoint(point);
  return new Response(null, { status: 204 });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === USAGE_ENDPOINT) return handleEvents(request, env);
    return new Response('Not found', { status: 404 });
  },
};
