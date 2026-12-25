/** Scoluna's home on the web. Shared links, canonical tags and the move notice point here. */
export const SITE_ORIGIN = 'https://scoluna.com';

/**
 * The address the app lived at before scoluna.com. It keeps working during the move
 * (docs/brand.md), and only there does the move notice show.
 */
export const LEGACY_HOSTS: readonly string[] = ['fun-math.chris-holder.workers.dev'];

/**
 * The canonical address of an in-app URL: scoluna.com, the same path, no query or fragment. The
 * start screen counts as Home: a search engine is a new visitor, whom every page leads there, and
 * index.html already names Home.
 */
export function canonicalUrl(url: string): string {
  const path = (url.split(/[?#]/)[0] || '/').replace(/^\/start$/, '/');
  return SITE_ORIGIN + (path.startsWith('/') ? path : `/${path}`);
}

/**
 * The address to hand out in links that outlive the page, such as printed login cards and group
 * invites: scoluna.com when the page is on the retiring address, otherwise the page's own origin
 * (so local servers and previews keep linking to themselves).
 */
export function publicOrigin(origin: string): string {
  try {
    return LEGACY_HOSTS.includes(new URL(origin).hostname) ? SITE_ORIGIN : origin;
  } catch {
    return origin;
  }
}
