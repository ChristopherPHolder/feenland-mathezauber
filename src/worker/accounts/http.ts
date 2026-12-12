/**
 * JSON over HTTP for the accounts API: every error is `{ "error": "<code>" }` with a fitting
 * status, every response is private and never cached, and nothing allows another origin.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly extra: Record<string, unknown> = {},
  ) {
    super(code);
  }
}

const HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: HEADERS });
}

export function noContent(): Response {
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
}

export function errorResponse(error: ApiError): Response {
  const headers: Record<string, string> = { ...HEADERS };
  const retryAfter = error.extra['retryAfter'];
  if (typeof retryAfter === 'number') headers['Retry-After'] = String(retryAfter);
  return new Response(JSON.stringify({ error: error.code, ...error.extra }), {
    status: error.status,
    headers,
  });
}

export const badRequest = (code: string) => new ApiError(400, code);
export const notFound = () => new ApiError(404, 'not_found');

/** Bodies of grown-up and player requests, except saves. */
export const MAX_BODY_BYTES = 64 * 1024;

/**
 * Only the app itself may change things: a request that names another origin is refused, and a
 * body must be JSON, which a plain cross-site form cannot send without a CORS preflight (which
 * this API never answers with an allow header).
 */
export function checkSameOrigin(request: Request): void {
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) throw new ApiError(403, 'cross_origin');
}

export async function readJson(request: Request, maxBytes = MAX_BODY_BYTES): Promise<unknown> {
  const type = request.headers.get('Content-Type') ?? '';
  if (!/^application\/json\b/i.test(type)) throw new ApiError(415, 'json_required');
  const declared = Number(request.headers.get('Content-Length') ?? 0);
  if (declared > maxBytes) throw new ApiError(413, 'too_large');
  const text = await request.text();
  if (new TextEncoder().encode(text).length > maxBytes) throw new ApiError(413, 'too_large');
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw badRequest('invalid_json');
  }
}

/** A JSON object body, or 400. */
export async function readObject(
  request: Request,
  maxBytes = MAX_BODY_BYTES,
): Promise<Record<string, unknown>> {
  const body = await readJson(request, maxBytes);
  if (!isObject(body)) throw badRequest('invalid_body');
  return body;
}

export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
