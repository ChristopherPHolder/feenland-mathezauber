/** The space French puts before `! ? ; : »` and after `«`, one that never breaks a line. */
const NBSP = '\u00a0';

function keepTogether(text: string): string {
  return text.replace(/ (?=[!?;:»])/g, NBSP).replace(/« /g, `«${NBSP}`);
}

/**
 * French texts whose punctuation stays with its word. French writes a space before `! ? ; :`
 * and inside « », and an ordinary space there lets a lone `!` slip onto its own line. Tables
 * are written with ordinary spaces, which everybody can see and type, and wrapped in this once,
 * where a game puts its languages together: `{ en, de, es, fr: french(fr) }`. Takes a text, or
 * a table or list of them however deep.
 */
export function french<T>(texts: T): T {
  if (typeof texts === 'string') return keepTogether(texts) as T;
  if (Array.isArray(texts)) return texts.map((text: unknown) => french(text)) as T;
  if (texts === null || typeof texts !== 'object') return texts;
  return Object.fromEntries(
    Object.entries(texts).map(([key, text]: [string, unknown]) => [key, french(text)]),
  ) as T;
}
