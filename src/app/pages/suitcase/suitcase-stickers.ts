import type { TripId } from './suitcase-levels';

/** Paper round the edge of every sticker, and the shape under its picture. */
interface StickerArt {
  readonly shape: 'round' | 'square' | 'badge';
  readonly ground: string;
  /** The picture, in a 100 × 100 box. */
  readonly art: string;
}

const STAR = 'M0-9 2.6-2.8 9-2.2 4.2 2.2 5.6 8.6 0 5.2-5.6 8.6-4.2 2.2-9-2.2-2.6-2.8z';
const star = (x: number, y: number, size: number, fill: string) =>
  `<path transform="translate(${x} ${y}) scale(${size})" d="${STAR}" fill="${fill}"/>`;

const ART: Readonly<Record<TripId, StickerArt>> = {
  cottage: {
    shape: 'round',
    ground: '#bfe6f5',
    art: `<circle cx="74" cy="28" r="9" fill="#ffd34d"/>
      <path d="M0 70q28-16 52-6t48-6v42H0z" fill="#7cc46b"/>
      <path d="M30 50h36v26H30z" fill="#fff1d6"/><path d="M24 52 48 30l24 22z" fill="#d9534a"/>
      <path d="M43 60h10v16H43z" fill="#8a5a34"/><path d="M57 34h6v10h-6z" fill="#b3453d"/>
      <circle cx="36" cy="62" r="3.6" fill="#7fc4e8"/>`,
  },
  beach: {
    shape: 'square',
    ground: '#8fdcf2',
    art: `<circle cx="26" cy="26" r="11" fill="#ffd34d"/>
      <path d="M0 58h100v18H0z" fill="#2f9fd0"/><path d="M0 72q30-8 100 2v26H0z" fill="#ffe0a0"/>
      <path d="M60 34q-20 2-24 20 24-12 48 0-4-18-24-20z" fill="#ff6f6f"/>
      <path d="M60 34q-8 6-8 14 8-3 16 0 0-8-8-14z" fill="#fff6e6"/>
      <path d="M60 34v46" stroke="#7a4a2b" stroke-width="3" stroke-linecap="round"/>`,
  },
  forest: {
    shape: 'badge',
    ground: '#d5efc9',
    art: `<path d="M22 70 34 34l12 36z" fill="#3f8f57"/><path d="M58 70 72 26l14 44z" fill="#2f7a49"/>
      <path d="M0 68h100v32H0z" fill="#8bc873"/>
      <path d="M30 80 50 48l20 32z" fill="#ff9d47"/><path d="M44 80 50 60l6 20z" fill="#7a4a1e"/>`,
  },
  snow: {
    shape: 'round',
    ground: '#a9d3f5',
    art: `<path d="M-4 82 32 30l34 52z" fill="#5d86c4"/><path d="M32 30 21 46l7 4 6-4 6 5 3-5z" fill="#fff"/>
      <path d="M40 84 70 40l34 44z" fill="#4770b0"/><path d="M70 40 60 55l7 3 5-4 6 4 1-5z" fill="#fff"/>
      <path d="M0 78h100v22H0z" fill="#f7fbff"/>
      <g fill="#fff"><circle cx="18" cy="22" r="3"/><circle cx="52" cy="16" r="3"/><circle cx="84" cy="24" r="3"/></g>`,
  },
  castle: {
    shape: 'badge',
    ground: '#f7cfe2',
    art: `<path d="M26 44h12v36H26zM62 44h12v36H62z" fill="#c9b8ee"/><path d="M36 54h28v26H36z" fill="#ddd0f7"/>
      <path d="M24 44 32 24l8 20zM60 44l8-20 8 20z" fill="#8a5fc7"/>
      <path d="M44 80V68q6-8 12 0v12z" fill="#5b3b8f"/>
      <path d="M50 54V36l12 4-12 5" fill="#ff5f8f" stroke="#5b3b8f" stroke-width="2"/>`,
  },
  island: {
    shape: 'round',
    ground: '#ffd9a8',
    art: `<path d="M0 66h100v34H0z" fill="#35a7c9"/><path d="M22 72q28-18 56 0z" fill="#ffe9b8"/>
      <path d="M50 66q-2-20 6-32" fill="none" stroke="#8a5a34" stroke-width="5" stroke-linecap="round"/>
      <g fill="#3f9d5a"><path d="M56 34q-20-10-28 6 14-6 28-6z"/><path d="M56 34q18-12 28 4-14-4-28-4z"/>
      <path d="M56 34q-14 4-14 18 6-12 14-18z"/><path d="M56 34q12 6 10 18-4-12-10-18z"/></g>`,
  },
  city: {
    shape: 'square',
    ground: '#26315f',
    art: `<path d="M8 46h18v44H8zM30 30h20v60H30zM54 52h16v38H54zM74 38h18v52H74z" fill="#4d5fa8"/>
      <g fill="#ffd97a"><path d="M12 52h4v5h-4zM19 62h4v5h-4zM35 38h4v5h-4zM42 38h4v5h-4zM35 50h4v5h-4zM42 62h4v5h-4zM58 60h4v5h-4zM79 46h4v5h-4zM85 58h4v5h-4z"/></g>
      <circle cx="66" cy="22" r="8" fill="#fff3c4"/>${star(20, 20, 0.5, '#fff3c4')}`,
  },
  world: {
    shape: 'round',
    ground: '#fff2cf',
    art: `<circle cx="50" cy="50" r="30" fill="#49aee0"/>
      <path d="M30 34q10-10 20-8 4 8-4 12t-8 14q-12-4-8-18zM56 46q14-6 22 2-2 18-14 24-8-6-6-14z" fill="#6cc067"/>
      <path d="M12 60Q50 88 90 36" fill="none" stroke="#e5487f" stroke-width="3.5" stroke-dasharray="5 6"/>
      <path d="m84 32 12-6-4 13-4-4z" fill="#e5487f"/>`,
  },
  moon: {
    shape: 'badge',
    ground: '#2c2560',
    art: `<path d="M4 92q46-34 92 0v8H4z" fill="#d9d5ea"/><ellipse cx="34" cy="88" rx="8" ry="3" fill="#b4aed0"/>
      <path d="M50 18q14 12 10 38H40q-4-26 10-38z" fill="#fff6ee"/><path d="M40 46l-10 14 11-2zM60 46l10 14-11-2z" fill="#ff5f7e"/>
      <circle cx="50" cy="38" r="5.5" fill="#66c8ef"/><path d="M44 58h12l-6 16z" fill="#ffb42e"/>
      ${star(20, 28, 0.55, '#ffe27a')}${star(82, 34, 0.45, '#ffe27a')}`,
  },
  rainbow: {
    shape: 'round',
    ground: '#dff0ff',
    art: `<g fill="none" stroke-width="7"><path d="M16 70a34 34 0 0 1 68 0" stroke="#ff6f7f"/>
      <path d="M23 70a27 27 0 0 1 54 0" stroke="#ffb03d"/><path d="M30 70a20 20 0 0 1 40 0" stroke="#6cc96f"/>
      <path d="M37 70a13 13 0 0 1 26 0" stroke="#5b9cf0"/></g>
      <g fill="#fff"><ellipse cx="20" cy="73" rx="14" ry="8"/><ellipse cx="80" cy="73" rx="14" ry="8"/></g>
      ${star(50, 26, 0.8, '#ffc93c')}`,
  },
  train: {
    shape: 'square',
    ground: '#2f3a78',
    art: `<circle cx="76" cy="28" r="9" fill="#fff3c4"/>${star(26, 24, 0.5, '#fff3c4')}${star(50, 34, 0.35, '#fff3c4')}
      <path d="M0 72h100v22H0z" fill="#4b8a63"/><path d="M0 74h100" stroke="#d8c7a8" stroke-width="4"/>
      <path d="M12 46h30v24H12z" fill="#5aa7e0"/><path d="M46 38h18v32H46z" fill="#e2483f"/>
      <path d="M62 50h24q4 0 4 6v14H62z" fill="#e2483f"/><path d="M76 38h8v13h-8z" fill="#ffc94a"/>
      <path d="M17 51h8v8h-8zM29 51h8v8h-8zM50 43h10v10H50z" fill="#ffe59a"/>
      <g fill="#2a2440"><circle cx="20" cy="71" r="5"/><circle cx="35" cy="71" r="5"/><circle cx="54" cy="71" r="6"/><circle cx="70" cy="71" r="5"/><circle cx="83" cy="71" r="5"/></g>`,
  },
  harbour: {
    shape: 'badge',
    ground: '#bfe9f7',
    art: `<path d="M0 66h100v34H0z" fill="#2f8fc4"/>
      <path d="M22 66 27 28h12l5 38z" fill="#fffaf0"/><path d="m25.3 41-1.4 10h18.2l-1.4-10z" fill="#e2483f"/>
      <path d="M26 20h14v9H26z" fill="#ffd34d"/><path d="m24 20 9-8 9 8z" fill="#e2483f"/>
      <path d="M16 68q17-9 34 0z" fill="#8f8aa6"/>
      <path d="M52 64h36l-7 13H58z" fill="#d9534a"/><path d="M69 26v36" stroke="#7a4a2b" stroke-width="3"/>
      <path d="M71 30q17 12 14 29H71z" fill="#fffaf0"/><path d="M67 36v23H55z" fill="#ffd76a"/>`,
  },
  jungle: {
    shape: 'round',
    ground: '#c9efc4',
    art: `<path d="M38 16h24v60H38z" fill="#7fd0ee"/><path d="M45 18v56M54 18v56" stroke="#fff" stroke-width="3" opacity=".8"/>
      <path d="M0 14h40l-3 66H0zM62 14h38v66H65z" fill="#2f8a50"/>
      <path d="M0 74h100v26H0z" fill="#4fae5f"/><ellipse cx="50" cy="76" rx="22" ry="6" fill="#8fdcf2"/>
      <g fill="#6cc067"><path d="M4 40q22-14 32 6-18-4-32-6zM96 34q-22-12-32 8 18-6 32-8zM8 66q18-12 28 4-14-4-28-4z"/></g>
      <path d="M66 62q-2-14 9-15 10 1 8 13-2 9-9 9z" fill="#e2483f"/><path d="M66 60q1 12 10 17l-3-14z" fill="#3a7fd0"/>
      <circle cx="75" cy="53" r="2.2" fill="#2a2440"/><path d="m83 53 7 3-7 3z" fill="#ffc94a"/>`,
  },
  volcano: {
    shape: 'badge',
    ground: '#ffcf9e',
    art: `<g fill="#c9b6c4"><circle cx="50" cy="18" r="9"/><circle cx="61" cy="13" r="8"/><circle cx="41" cy="12" r="6"/></g>
      <path d="M10 84 40 32h20l30 52z" fill="#7a4a50"/>
      <path d="M40 32h20l5 9q-4 4-6 0t-5 8-6-4-5 1-7-6z" fill="#ff7a2f"/>
      <path d="M50 44q8 14-2 24t4 18" fill="none" stroke="#ff9d2f" stroke-width="6" stroke-linecap="round"/>
      <path d="M0 80q50-12 100 0v20H0z" fill="#5fa05a"/>`,
  },
  desert: {
    shape: 'square',
    ground: '#ffe1a8',
    art: `<circle cx="24" cy="28" r="10" fill="#ff9d47"/>
      <path d="M28 72 54 32l26 40z" fill="#e8b765"/><path d="M54 32 80 72H60z" fill="#c78f45"/>
      <path d="M0 72q30-12 58-2t42-4v26H0z" fill="#f5c877"/>
      <path d="M22 82V52M22 70h-9V60M22 66h9V56" fill="none" stroke="#3f9d5a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  reef: {
    shape: 'round',
    ground: '#3fb4d8',
    art: `<path d="M0 76q50-14 100 0v24H0z" fill="#ffe0a0"/>
      <path d="M22 80V58m0 12-9-9m9 4 9-9" stroke="#ff6f91" stroke-width="6" stroke-linecap="round" fill="none"/>
      <path d="M80 80q-9-12 0-22t0-20" stroke="#4fbf7a" stroke-width="6" stroke-linecap="round" fill="none"/>
      <path d="M34 42q18-17 34 0-16 17-34 0z" fill="#ff9d2f"/><path d="M36 42 24 33v18z" fill="#ff7a2f"/>
      <path d="M48 34.5q-4 8 0 15" stroke="#fffaf0" stroke-width="4" fill="none"/><circle cx="59" cy="40" r="2.6" fill="#2a2440"/>
      <g fill="none" stroke="#e8fbff" stroke-width="2.5"><circle cx="72" cy="26" r="4"/><circle cx="64" cy="17" r="2.5"/></g>`,
  },
  clouds: {
    shape: 'badge',
    ground: '#a9d6fb',
    art: `<path d="M34 40h32v28H34z" fill="#fff0c9"/><path d="M26 34h11v34H26zM63 34h11v34H63zM44 28h12v40H44z" fill="#ffe3a6"/>
      <path d="m23 35 8.5-15L40 35zM60 35l8.5-15L77 35zM41 29l9-17 9 17z" fill="#ff8fb0"/>
      <path d="M45 68V58q5-7 10 0v10z" fill="#b5703a"/>
      <g fill="#fff"><circle cx="24" cy="72" r="13"/><circle cx="42" cy="75" r="14"/><circle cx="61" cy="75" r="14"/><circle cx="78" cy="71" r="12"/><path d="M20 72h62v14H20z"/></g>`,
  },
  stars: {
    shape: 'round',
    ground: '#1c1a4a',
    art: `<circle cx="54" cy="54" r="19" fill="#ffb347"/><path d="M36 48q18 7 36-2M36 60q18 6 35 0" stroke="#f08a3c" stroke-width="4" fill="none"/>
      <path d="M31 65Q14 78 27 77q32-6 53-31 6-10-9-5" fill="none" stroke="#e9d9ff" stroke-width="5" stroke-linecap="round"/>
      <circle cx="24" cy="36" r="7" fill="#7ddf9b"/>
      ${star(76, 24, 0.75, '#ffe27a')}${star(46, 20, 0.4, '#fff')}${star(82, 70, 0.4, '#fff')}`,
  },
  mill: {
    shape: 'square',
    ground: '#cdeefb',
    art: `<circle cx="20" cy="26" r="8" fill="#ffd34d"/><path d="M0 68h100v32H0z" fill="#7cc46b"/>
      <path d="M41 78 46 42h14l5 36z" fill="#fff1d6"/><path d="M43 44q10-18 20 0z" fill="#8a5a34"/>
      <path d="M49 78V67q4-5 8 0v11z" fill="#8a5a34"/><circle cx="53" cy="55" r="3" fill="#7fc4e8"/>
      <g transform="rotate(20 53 40)" fill="#fffdf8" stroke="#b5703a" stroke-width="2"><path d="M54 38h24v8H54zM52 42H28v-8h24zM51 41V17h-8v24zM55 41v24h8V41z"/></g>
      <circle cx="53" cy="40" r="3.6" fill="#b5703a"/>
      <g fill="#e2483f"><path d="M14 78q6 6 12 0l-1 9H15zM74 78q6 6 12 0l-1 9H75z"/></g>
      <g fill="#ffc94a"><path d="M27 82q5 6 11 0l-1 8h-9zM62 82q5 6 11 0l-1 8h-9z"/></g>`,
  },
  circus: {
    shape: 'badge',
    ground: '#5b4fa6',
    art: `${star(22, 30, 0.45, '#ffe27a')}${star(80, 28, 0.55, '#ffe27a')}
      <path d="M0 76h100v24H0z" fill="#7cc46b"/><path d="M20 52h60v28H20z" fill="#fffaf0"/>
      <path d="M20 52h12v28H20zM44 52h12v28H44zM68 52h12v28H68z" fill="#e2483f"/>
      <path d="M50 24 12 54h76z" fill="#e2483f"/><path d="M50 24 27 54h15zM50 24l8 30h15z" fill="#fffaf0"/>
      <path d="M43 80V66q7-10 14 0v14z" fill="#4a2f6b"/>
      <path d="M50 25V10l13 5-13 5" fill="#ffc94a" stroke="#b5703a" stroke-width="2" stroke-linejoin="round"/>`,
  },
};

const SHAPES: Record<StickerArt['shape'], string> = {
  round: '<circle cx="50" cy="50" r="46"/>',
  square: '<rect x="6" y="10" width="88" height="80" rx="12"/>',
  badge: '<path d="M50 4 92 18v36q-4 28-42 42Q12 82 8 54V18z"/>',
};

/** A trip's travel sticker as SVG source: a white paper edge round a little picture. */
export function stickerSvg(trip: TripId): string {
  const { shape, ground, art } = ART[trip];
  const outline = SHAPES[shape];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="256" height="256">
    <clipPath id="c">${outline}</clipPath>
    <g fill="${ground}">${outline}</g><g clip-path="url(#c)">${art}</g>
    <g fill="none" stroke="#fffdf8" stroke-width="7" stroke-linejoin="round">${outline}</g></svg>`;
}

/** The sticker as a data URL, for an image in the page or a texture on the 3D case. */
export function stickerUrl(trip: TripId): string {
  return `data:image/svg+xml,${encodeURIComponent(stickerSvg(trip))}`;
}
