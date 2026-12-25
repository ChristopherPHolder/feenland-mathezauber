import { CircleGeometry, Group, Mesh, SphereGeometry } from 'three';
import type { Bit } from '../../shared/bits/bits';
import { solids } from '../../shared/bits/bits-solid';
import type { Kit } from '../../shared/three/toy-kit';
import { bodyBits, hatBits, moonBits, noxBody, noxWing, wingBits } from './ball-things';
import type { Wing } from './ball-wings';

/** Baked into one mesh. */
export function made(kit: Kit, key: string, bits: () => readonly Bit[], shade = false): Mesh {
  const mesh = kit.bake(key, () => {
    const root = solids(kit, bits());
    // Small round things need no fine ball.
    const lump = kit.shape('lump', () => new SphereGeometry(1, 14, 9));
    root.traverse((one) => {
      if (one instanceof Mesh && one.geometry === kit.ball && one.scale.x < 0.3)
        one.geometry = lump;
    });
    return root;
  });
  mesh.castShadow = shade;
  mesh.receiveShadow = shade;
  return mesh;
}

/** The moon is as round as it gets, however big it is. */
export const makeMoon = (kit: Kit): Mesh =>
  kit.bake('moon', () => {
    const root = solids(kit, moonBits);
    const disc = kit.shape('moon disc', () => new CircleGeometry(1, 96));
    root.traverse((one) => {
      if (one instanceof Mesh) one.geometry = disc;
    });
    return root;
  });

/** Something with two wings that open and close. */
class Winged {
  readonly root = new Group();
  constructor(
    protected readonly left: Mesh,
    protected readonly right: Mesh,
    ...more: readonly Mesh[]
  ) {
    this.root.add(left, right, ...more);
  }
  /** 0: spread out flat. */
  flap(angle: number) {
    this.left.rotation.y = angle;
    this.right.rotation.y = -angle;
  }
}
export class ButterflyModel extends Winged {
  constructor(kit: Kit, wing: Wing) {
    const looks = wing.slice(0, 3).join('');
    const hat = hatBits(wing);
    super(
      made(kit, `wing left ${looks}`, () => wingBits(wing, -1), true),
      made(kit, `wing right ${looks}`, () => wingBits(wing, 1), true),
      made(kit, 'body', () => bodyBits, true),
      ...(hat.length ? [made(kit, `hat ${wing[3]}`, () => hat, true)] : []),
    );
  }
}
export class NoxModel extends Winged {
  private readonly awake: Mesh;
  private readonly dozing: Mesh;
  constructor(kit: Kit) {
    const awake = made(kit, 'nox', () => noxBody(), true);
    const dozing = made(kit, 'nox dozing', () => noxBody(true), true);
    super(
      made(kit, 'nox left', () => noxWing(-1), true),
      made(kit, 'nox right', () => noxWing(1), true),
      awake,
      dozing,
    );
    this.awake = awake;
    this.dozing = dozing;
    this.dozes(false);
  }
  dozes(asleep: boolean) {
    this.awake.visible = !asleep;
    this.dozing.visible = asleep;
  }
}
