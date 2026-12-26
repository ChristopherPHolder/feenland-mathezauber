import { Group, type Material, type Mesh } from 'three';
import { made } from '../../shared/bits/bits-solid';
import type { Kit } from '../../shared/three/toy-kit';
import {
  bodyBits,
  eyeBits,
  type Gaze,
  handBits,
  type Mouth,
  mouthBits,
  pupilBits,
} from './picky-bits';
import { LOOKS } from './picky-looks';

const GAZES = ['open', 'shut', 'glad'] as const satisfies readonly Gaze[];
const MOUTHS = ['smile', 'open', 'chew', 'bah'] as const satisfies readonly Mouth[];

/** A monster of the 3D world. `root` stands behind the table, `hands` lie on it. */
export class MonsterModel {
  readonly root = new Group();
  readonly hands: Mesh;
  private readonly face = new Group();
  private readonly pupils: Mesh;
  private readonly eyes: Readonly<Record<Gaze, Mesh>>;
  private readonly mouths: Readonly<Record<Mouth, Mesh>>;

  constructor(kit: Kit, look: number, fur: Material) {
    const one = LOOKS[look]!;
    const all = <K extends string>(keys: readonly K[], make: (key: K) => Mesh) =>
      Object.fromEntries(keys.map((key) => [key, make(key)])) as Record<K, Mesh>;
    this.eyes = all(GAZES, (gaze) => made(kit, `eyes ${look} ${gaze}`, () => eyeBits(one, gaze)));
    this.mouths = all(MOUTHS, (mouth) => made(kit, `mouth ${mouth}`, () => mouthBits(mouth)));
    this.pupils = made(kit, `pupils ${look}`, () => pupilBits(one));
    this.hands = made(kit, `hands ${look}`, () => handBits(one), true);
    this.face.add(...Object.values(this.eyes), ...Object.values(this.mouths), this.pupils);
    const body = made(kit, `monster ${look}`, () => bodyBits(one), true);
    body.material = this.hands.material = fur;
    this.root.add(body, this.face);
    this.shows('open', 'smile');
  }
  shows(gaze: Gaze, mouth: Mouth) {
    for (const key of GAZES) this.eyes[key].visible = key === gaze;
    for (const key of MOUTHS) this.mouths[key].visible = key === mouth;
    this.pupils.visible = gaze === 'open';
  }
  /** Where it looks: -1 to 1 to the side, and up and down. */
  looksAt(x: number, y: number) {
    this.pupils.position.set(x * 0.07, -y * 0.07, 0);
  }
  /** Its mouth goes up and down while it eats. */
  chews(share: number) {
    this.mouths.chew.scale.set(1 - share * 0.12, 1 + share * 0.05, 1);
    this.mouths.chew.position.y = share * 0.05;
  }
}
