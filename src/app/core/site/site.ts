/** Scoluna's home on the web. Shared links, canonical tags and the move notice point here. */
export const SITE_ORIGIN = 'https://scoluna.com';

/**
 * The address the app lived at before scoluna.com. It keeps working during the move
 * (docs/brand.md), and only there does the move notice show.
 */
export const LEGACY_HOSTS: readonly string[] = ['fun-math.chris-holder.workers.dev'];

/** The canonical address of an in-app URL: scoluna.com, the same path, no query or fragment. */
export function canonicalUrl(url: string): string {
  const path = url.split(/[?#]/)[0] || '/';
  return SITE_ORIGIN + (path.startsWith('/') ? path : `/${path}`);
}
