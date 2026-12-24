/** Browsers known to work, by their context class, so the check costs one GL context, not many. */
const working = new WeakSet<object>();

/** WebGL 2 is what Three.js needs; jsdom and very old browsers lack it. */
export function supportsWebGL(document: Document): boolean {
  const context = document.defaultView?.WebGL2RenderingContext;
  if (typeof context === 'undefined') return false;
  if (working.has(context)) return true;
  try {
    if (!document.createElement('canvas').getContext('webgl2')) return false;
  } catch {
    return false;
  }
  working.add(context);
  return true;
}
