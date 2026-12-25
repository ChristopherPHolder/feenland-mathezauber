/**
 * Makes `src/app/pages/globe/globe-atlas.ts`: the coasts of the whole world, small enough to load
 * with the game "Around the World". The data is Natural Earth's (public domain), in the TopoJSON
 * files of the `world-atlas` package:
 *
 *   node scripts/globe/atlas.cjs <world-atlas>/countries-50m.json <topojson-client folder>
 *
 * Only the countries a level can ask for keep a shape of their own. All others melt into the rest
 * of their continent, so no line of the game says where a border runs that somebody argues about.
 */
const { readFileSync, writeFileSync } = require('node:fs');
const { join, resolve } = require('node:path');

const [, , file, client] = process.argv;
const { mergeArcs } = require(resolve(client, 'dist/topojson-client.js'));
const world = JSON.parse(readFileSync(file, 'utf8'));

/** ISO numbers. The named ones keep their own shape. */
const NAMED = {
  276: 'de',
  250: 'fr',
  724: 'es',
  380: 'it',
  826: 'gb',
  616: 'pl',
  578: 'no',
  752: 'se',
  246: 'fi',
  300: 'gr',
  620: 'pt',
  372: 'ie',
  '040': 'at',
  756: 'ch',
  352: 'is',
  528: 'nl',
  208: 'dk',
  '056': 'be',
  203: 'cz',
  348: 'hu',
  642: 'ro',
  100: 'bg',
  191: 'hr',
  124: 'ca',
  840: 'us',
  484: 'mx',
  '076': 'br',
  '032': 'ar',
  '036': 'au',
  392: 'jp',
  450: 'mg',
  818: 'eg',
  710: 'za',
  356: 'in',
  156: 'cn',
};
const list = (text) => text.split(/\s+/).filter(Boolean);
const EUROPE = list(`276 250 724 380 826 616 578 752 246 300 620 372 040 756 352 528 208 056 203 348
  642 100 191 804 703 705 688 674 499 498 492 470 807 442 440 438 428 233 070 112 020 008 336 248
  234 831 832 833 643`);
const NORTH = list(`124 840 484 304 060 084 188 192 212 214 222 308 320 332 340 388 558 591 630 044
  052 028 659 660 662 663 670 500 534 652 666 796 850 092 136`);
const SOUTH = list('076 032 152 170 218 238 328 600 604 740 858 862 068 533 531 780');
const AFRICA = list(`012 024 204 072 854 108 120 132 140 148 174 178 180 384 262 818 226 232 748 231
  266 270 288 324 624 404 426 430 434 450 454 466 478 480 504 508 516 562 566 646 678 686 690 694
  706 710 728 729 834 768 788 800 732 894 716 654`);
const OCEANIA =
  list(`036 554 598 242 090 548 540 882 776 583 584 585 580 316 016 612 520 570 184 296
  876 258 574`);
const AT_SEA = list('239 260 334 086');
const continentOf = ({ id, properties }) => {
  if (id === '010') return 'an';
  if (AT_SEA.includes(id) || /Indian Ocean Ter|Ashmore/.test(properties.name)) return null;
  if (properties.name === 'Kosovo') return 'eu';
  if (properties.name === 'Somaliland') return 'af';
  for (const [name, ids] of [
    ['eu', EUROPE],
    ['na', NORTH],
    ['sa', SOUTH],
    ['af', AFRICA],
    ['oc', OCEANIA],
  ])
    if (ids.includes(id)) return name;
  return 'as';
};

// ---- The arcs, simplified: finely in Europe, which is seen close up ---------------------------

const { scale, translate } = world.transform;
const arcs = world.arcs.map((arc) => {
  let [x, y] = [0, 0];
  return arc.map(([dx, dy]) => [
    (x += dx) * scale[0] + translate[0],
    (y += dy) * scale[1] + translate[1],
  ]);
});
const inEurope = ([x, y]) => x > -26 && x < 46 && y > 33 && y < 72;
function simplify(points) {
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [from, to] = stack.pop();
    const [a, b] = [points[from], points[to]];
    const squeeze = Math.cos((((a[1] + b[1]) / 2) * Math.PI) / 180);
    const [dx, dy] = [(b[0] - a[0]) * squeeze, b[1] - a[1]];
    const long = Math.hypot(dx, dy);
    let [far, at] = [0, -1];
    for (let n = from + 1; n < to; n++) {
      const [px, py] = [(points[n][0] - a[0]) * squeeze, points[n][1] - a[1]];
      const along = long ? Math.max(0, Math.min(1, (px * dx + py * dy) / long ** 2)) : 0;
      const off = Math.hypot(px - along * dx, py - along * dy) * (inEurope(points[n]) ? 4 : 1);
      if (off > far) [far, at] = [off, n];
    }
    if (far < 0.26) continue;
    keep[at] = 1;
    stack.push([from, at], [at, to]);
  }
  return points.filter((_, n) => keep[n]);
}
const fine = arcs.map(simplify);
const lineOf = (ids) => {
  const points = [];
  for (const id of ids) {
    const arc = id < 0 ? [...fine[~id]].reverse() : fine[id];
    points.push(...(points.length ? arc.slice(1) : arc));
  }
  return points;
};
const area = (ring) => {
  let sum = 0;
  ring.forEach(([x, y], n) => {
    const [nx, ny] = ring[(n + 1) % ring.length];
    sum += (x * ny - nx * y) * Math.cos((((y + ny) / 2) * Math.PI) / 180);
  });
  return Math.abs(sum / 2);
};

// ---- Shapes ----------------------------------------------------------------------------------------

const groups = new Map();
for (const geometry of world.objects.countries.geometries) {
  if (!geometry.type) continue;
  const home = continentOf(geometry);
  if (!home) continue;
  const name = NAMED[geometry.id];
  const parts = geometry.type === 'Polygon' ? [geometry.arcs] : geometry.arcs;
  for (const part of parts) {
    const middle = lineOf(part[0]);
    const x = middle.reduce((sum, [px]) => sum + px, 0) / middle.length;
    const y = middle.reduce((sum, [, py]) => sum + py, 0) / middle.length;
    // What belongs to a country far away belongs to the continent it lies on.
    let own = name && !/Ashmore/.test(geometry.properties.name) ? name : home;
    if (home === 'eu' && x < -40) own = y > 5 && y < 10 ? 'sa' : y < 8 ? 'sa' : 'na';
    else if (home === 'eu' && x > 40 && y < 0) own = 'af';
    else if (home === 'eu' && y < 33) own = 'af';
    else if (geometry.id === '840' && y < 23 && x < -150) own = 'oc';
    else if (geometry.id === '643') own = 'ru';
    if (!groups.has(own)) groups.set(own, []);
    groups.get(own).push({ type: 'Polygon', arcs: part });
  }
}
const encode = (points) => {
  let text = '';
  let before = [0, 0];
  for (const point of points) {
    const next = point.map((value) => Math.round(value * 25));
    for (const n of [0, 1]) {
      const step = next[n] - before[n];
      let value = step < 0 ? ~(step << 1) : step << 1;
      while (value >= 32) {
        text += String.fromCharCode((32 | (value & 31)) + 63);
        value >>= 5;
      }
      text += String.fromCharCode(value + 63);
    }
    before = next;
  }
  // Backslash and quote would need an escape: two signs that never come up take their place.
  return text.replaceAll('\\', '!').replaceAll('`', '#');
};
let count = 0;
const rows = [...groups]
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([name, some]) => {
    const { arcs: polygons } = mergeArcs(world, some);
    const rings = polygons.flatMap((polygon) =>
      polygon.map(lineOf).filter((ring, n) => {
        const close = inEurope(ring[0]);
        return ring.length > 3 && area(ring) > (n ? 1.5 : close ? 0.1 : 0.45);
      }),
    );
    count += rings.reduce((sum, ring) => sum + ring.length, 0);
    return `  ${name === 'in' || name === 'is' || name === 'as' ? `'${name}'` : name}: [\n${rings.map((ring) => `    '${encode(ring)}',`).join('\n')}\n  ],`;
  });
writeFileSync(
  join(__dirname, '../../src/app/pages/globe/globe-atlas.ts'),
  `// Made by \`scripts/globe/atlas.cjs\` from Natural Earth (public domain). Do not edit by hand.

/**
 * The land of the Earth. Every line is the edge of a piece of land or of a hole in it, as steps
 * from point to point in 1/25 of a degree. Two letters name a country a level can ask for; \`af\`,
 * \`as\`, \`eu\`, \`na\`, \`sa\`, \`oc\` and \`an\` are the rest of each continent, and \`ru\` lies on two.
 */
// prettier-ignore
export const ATLAS = {
${rows.join('\n')}
} as const;
`,
);
console.log(count, 'points', [...groups.keys()].join(' '));
