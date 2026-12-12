import { vi } from 'vite-plus/test';

/** One request the app made, as a spec sees it. */
export interface SentRequest {
  readonly method: string;
  readonly path: string;
  readonly body: unknown;
  readonly credentials: RequestCredentials | undefined;
}

interface Answer {
  readonly status?: number;
  readonly body?: unknown;
}

type Reply = Answer | ((request: SentRequest) => Answer);

/**
 * Replaces `fetch` with a table of answers keyed by `"METHOD /path"` (query included). Any
 * request without an answer gets a 404 `not_found`. Returns the requests sent, in order.
 */
export function mockAccountsFetch(answers: Record<string, Reply>): SentRequest[] {
  const sent: SentRequest[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn((input: string, init: RequestInit = {}) => {
      const request: SentRequest = {
        method: init.method ?? 'GET',
        path: input,
        body: typeof init.body === 'string' ? JSON.parse(init.body) : undefined,
        credentials: init.credentials,
      };
      sent.push(request);
      const found: Reply = answers[`${request.method} ${request.path}`] ?? {
        status: 404,
        body: { error: 'not_found' },
      };
      const reply = typeof found === 'function' ? found(request) : found;
      const status = reply.status ?? 200;
      return Promise.resolve(
        new Response(status === 204 ? null : JSON.stringify(reply.body ?? null), {
          status,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    }),
  );
  return sent;
}
