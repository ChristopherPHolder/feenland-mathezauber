import { clueOf, type Clues } from './dig-lines';

/** The glazes of the stones, and what the wall behind a picture is laid with. */
export const GLAZES = {
  r: '#e0454f',
  o: '#f08a34',
  y: '#ffce3a',
  g: '#4fae57',
  d: '#25794a',
  b: '#3673c9',
  c: '#58b9e6',
  p: '#f284ab',
  v: '#8d62c9',
  n: '#b06c38',
  k: '#3d3a5c',
  w: '#f7f1e3',
  s: '#a7a3b8',
  t: '#e2b27c',
} as const;
export type Glaze = keyof typeof GLAZES;

/** Every picture in letters: what the wall behind it is laid with, then row by row the glazes, or a
 *  dot where no stone belongs. */
const DRAWN = {
  // Four by four, one number in every line.
  mushroom: ['c', '.rr./rrrr/.tt./.tt.'],
  boot: ['y', 'nn../nn../nnnn/kkkk'],
  hat: ['p', '.kk./.kk./.rr./kkkk'],
  hut: ['c', '.rr./rrrr/yyyy/yyyy'],
  boat: ['c', '..w./.www/nnnn/.nn.'],
  goblet: ['v', 'yyyy/yyyy/.yy./.yy.'],
  // Five by five, one number.
  tree: ['c', '..g../.ggg./ggggg/..n../..n..'],
  house: ['c', '..r../.rrr./rrrrr/.yyy./.yny.'],
  apple: ['c', '..n../.rrr./rrrrr/rrrrr/.rrr.'],
  ice: ['c', '.ppp./ppppp/.ttt./.ttt./..t..'],
  shirt: ['y', 'bbbbb/bbbbb/.bbb./.bwb./.bbb.'],
  bell: ['v', '..y../.yyy./.yyy./yyyyy/..o..'],
  sail: ['c', '..w../.www./.wwww/nnnnn/.nnn.'],
  gem: ['k', '..c../.ccc./ccccc/.ccc./..c..'],
  cup: ['y', 'bbbb./bbbbb/bbbbb/bbbb./.bb..'],
  chick: ['c', '.yy../oyyyy/.yyyy/.yyy./.oo..'],
  carrot: ['c', '.ggg./ooooo/.ooo./.ooo./..o..'],
  rocket: ['k', '..r../.www./.wcw./.www./ooooo'],
  // Nothing is given away: only where the ways overlap a stone is certain.
  drop: ['y', '..b.../..bb../.bbbb./.bbbb./.bbbb./..bb..'],
  balloon: ['c', '..rr../.rrrr./.rrrr./..rr../..n.../..n...'],
  bottle: ['y', '..nn../..gg../.gggg./.gwwg./.gwwg./.gggg.'],
  strawberry: ['c', '..gg../.rrrr./.rrrr./..rr../..rr../...r..'],
  acorn: ['g', '..n.../.nnnn./.nnnn./.tttt./..tt../..tt..'],
  pear: ['c', '...n../..gg../..gg../.gggg./.gggg./..gg..'],
  banana: ['c', 'n...../yy..../yyy.../.yyyy./..yyyy/....y.'],
  // Two and three numbers in a line.
  heart: ['w', 'rr.rr/rrrrr/rrrrr/.rrr./..r..'],
  cat: ['c', 'n...n/nnnnn/ngngn/nnpnn/nnnnn'],
  umbrella: ['c', '.vvv./vvvvv/..n../..n.n/..nnn'],
  cactus: ['t', '..g../g.g.g/ggggg/..g../..g..'],
  butterfly: ['g', 'v...v/vvkvv/.vkv./ppkpp/p...p'],
  frog: ['c', 'g...g/ggggg/ggggg/.ggg./gg.gg'],
  car: ['c', '..rr./.rwwr/rrrrr/rrrrr/.k.k.'],
  crown: ['v', 'y.y.y/y.y.y/yyyyy/ybyby/yyyyy'],
  anchor: ['c', '..kk../..kk../kkkkkk/..kk../k.kk.k/.kkkk.'],
  fish: ['b', '..o.../.ooo.o/okoooo/oooooo/.ooo.o/..o...'],
  dog: ['c', 'nn..nn/nnnnnn/.nnnn./.nkkn./.nnnn./..rr..'],
  tulip: ['c', 'r.rr.r/rrrrrr/.rrrr./..gg../g.gg../.ggg..'],
  sun: ['c', 'y.yy.y/.yyyy./yyyyyy/yyyyyy/.yyyy./y.yy.y'],
  turtle: ['y', '...gg./..gggg/tggggg/tttttt/.tt.tt'],
  crab: ['t', 'r....r/rr..rr/.rrrr./rkrrkr/.rrrr./r.rr.r'],
  // Seven by seven.
  elephant: ['y', '..ssss./ssssss./sksssss/s.sssss/s.sssss/..s..s./..s..s.'],
  spaceship: ['k', '...r.../..www../..wcw../..www../.rwwwr./rr.w.rr/...o...'],
  owl: ['k', 'n.....n/nnnnnnn/nwwnwwn/nnnonnn/ntttttn/ntttttn/oo...oo'],
  whale: ['c', '....w.w/.....w./..bbbb./bbbbbb./bkbbbbb/bbbbbb./.wwww..'],
  ship: ['c', '...n.../..wnw../.wwnww./wwwnwww/...n.../nnnnnnn/.nnnnn.'],
  duck: ['c', '..yyy../ooyky../..yyy../y..yyy./yyyyyyy/.yyyyy./..o.o..'],
  parasol: ['c', '...v.../..vvv../vvvvvvv/v..n..v/...n.../...n.n./...nnn.'],
  palm: ['c', '.gg.gg./ggggggg/g..n..g/...n.../...n.../..nnn../.yyyyy.'],
  // Eight squares wide.
  camel: ['y', '.nn...../.nn..n../..n.nnn./..nnnnnn/...nnnnn/...n...n/...n...n'],
  moth: ['g', 'vv....vv/vvv..vvv/vpvkkvpv/.vvkkvv./..vkkv../.vvkkvv./vpv..vpv/vv....vv'],
  castle: ['c', 's.s..s.s/sss..sss/.s.ss.s./.ssssss./.ssssss./.sskkss./.sskkss./ssskksss'],
  dino: ['y', '....ggg./....gkgg/....ggg./g...gg../gg.gggg./ggggggg./.gggg.../.g..g...'],
  snail: ['c', '.....y.y/..nn..yy/.nnnn.yy/nnrrnnyy/nnrrnnyy/.nnnnyy./yyyyyyy.'],
  tomcat: ['y', 'kk....kk/kkk..kkk/kkkkkkkk/kgkkkkgk/kkkkkkkk/kkkppkkk/kkkkkkkk/.kkkkkk.'],
  penguin: ['c', '..kkkk../.kkkkkk./.kwkkwk./kkwoowkk/kwwwwwwk/kwwwwwwk/.wwwwww./.oo..oo.'],
  pyramid: ['c', 'yy....../yy..t.../...ttt../..ttttt./.ttttttt/tttttttt'],
  meerkat: ['y', '..nnn.../.nknkn../.nnknn../..nnn..n/..ttn..n/.nttnn.n/.nttnnnn/.nn.nn..'],
} as const satisfies Record<string, readonly [Glaze, string]>;
export type PictureId = keyof typeof DRAWN;
export const PICTURES = Object.keys(DRAWN) as readonly PictureId[];

export interface Picture {
  readonly id: PictureId;
  readonly width: number;
  readonly height: number;
  /** Row by row: the glaze of the stone, or null where none belongs. */
  readonly squares: readonly (Glaze | null)[];
  /** What shows between the stones once all of them are found. */
  readonly ground: Glaze;
}
/** A picture, or the same one looking the other way. */
export function pictureOf(id: PictureId, mirrored = false): Picture {
  const [ground, drawn] = DRAWN[id];
  const rows = drawn.split('/').map((row) => (mirrored ? [...row].reverse() : [...row]));
  return {
    id,
    ground,
    width: rows[0]!.length,
    height: rows.length,
    squares: rows.flat().map((letter) => (letter === '.' ? null : (letter as Glaze))),
  };
}
export function cluesOf({ width, height, squares }: Picture): Clues {
  const stone = (x: number, y: number) => squares[y * width + x] !== null;
  const count = (n: number) => Array.from({ length: n }, (_, k) => k);
  return {
    rows: count(height).map((y) => clueOf(count(width).map((x) => stone(x, y)))),
    columns: count(width).map((x) => clueOf(count(height).map((y) => stone(x, y)))),
  };
}
