/**
 * The little Markdown the guides use: headings, paragraphs, lists, tables, **bold**, *emphasis* and
 * links. Anything else is an error in the text, not a feature to add quietly.
 */
export interface GuideText {
  readonly meta: Readonly<Record<string, string>>;
  /** The blocks of HTML, one per heading, paragraph, list or `{{slot}}`. */
  readonly blocks: readonly string[];
}

export const escapeHtml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
export const escapeAttribute = (text: string) => escapeHtml(text).replaceAll('"', '&quot;');

/** A short sum, "17 : 5 = 3 R 2", stays on one line; a long one may break. */
const keepSums = (text: string) =>
  text.replace(/[\d□](?:[\d,]*)(?: (?:[+−×·:=<>○]|R|reste|resto|Rest) [\d□][\d,]*)+/g, (sum) =>
    sum.length > 24 ? sum : sum.replaceAll(' ', '\u00a0'),
  );

function inline(text: string, link: (target: string) => string): string {
  return escapeHtml(keepSums(text))
    .replace(/\\([*_|[\]])/g, '$1')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(?<![\w*])[*_](?!\s)([^*_]+?)[*_](?![\w*])/g, '<em>$1</em>')
    .replace(
      /\[([^\]]+)\]\(([^)\s]+)\)/g,
      (_, label: string, target: string) => `<a href="${link(target)}">${label}</a>`,
    );
}

const slug = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '');

const cells = (line: string) =>
  line
    .replace(/^\||\|$/g, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim());

export function parseGuide(source: string, link: (target: string) => string): GuideText {
  const [, head, body] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(source) ?? [];
  if (!head) throw new Error('A guide starts with its title, description and slug between ---.');
  const meta = Object.fromEntries(
    head
      .replace(/\n\s+/g, ' ')
      .split('\n')
      .map((line) => {
        const at = line.indexOf(':');
        const value = line.slice(at + 1).trim();
        return [line.slice(0, at), value.replace(/^(['"])(.*)\1$/, '$2').replaceAll("''", "'")];
      }),
  );
  const text = (part: string) => inline(part.replace(/\s*\n\s*/g, ' '), link);
  const list = (tag: string, part: string, marker: RegExp) =>
    `<${tag}>${part
      .split(marker)
      .filter((item) => item.trim())
      .map((item) => `<li>${text(item.trim())}</li>`)
      .join('')}</${tag}>`;
  const blocks = body
    .trim()
    .split(/\n{2,}/)
    .map((part) => {
      const heading = /^(#{1,3}) (.+)$/.exec(part);
      if (heading) {
        const level = heading[1].length;
        const id = level > 1 ? ` id="${slug(heading[2])}"` : '';
        return `<h${level}${id}>${text(heading[2])}</h${level}>`;
      }
      if (/^\{\{[\w-]+\}\}$/.test(part)) return part;
      if (part.startsWith('- ')) return list('ul', part, /^- /m);
      if (/^\d+\. /.test(part)) return list('ol', part, /^\d+\. /m);
      if (part.startsWith('|')) {
        const [top, , ...rows] = part.split('\n').map(cells);
        const row = (tag: string, items: string[]) =>
          `<tr>${items.map((item) => `<${tag}>${text(item)}</${tag}>`).join('')}</tr>`;
        return `<div class="table" tabindex="0"><table><thead>${row('th', top)}</thead><tbody>${rows.map((items) => row('td', items)).join('')}</tbody></table></div>`;
      }
      return `<p>${text(part)}</p>`;
    });
  return { meta, blocks };
}
