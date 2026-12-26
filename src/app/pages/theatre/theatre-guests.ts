import { ExtrudeGeometry, Group, Mesh, Shape, Vector3 } from 'three';
import type { Kit } from '../../shared/three/toy-kit';
import { PUPPET_LOOKS, shade } from './theatre-art';
import type { PuppetKind } from './theatre-plays';

/** Where the neck is, about which a sleepy head tips. */
export const HEAD_AT = -0.32;
const at = (x: number, y: number, z: number) => new Vector3(x, y, z);

export interface Guest {
  readonly root: Group;
  readonly head: Group;
  readonly paws: readonly Mesh[];
}

/** One of the audience, seen from behind on its chair: a head with its ears, and two paws. */
export function makeGuest(kit: Kit, kind: PuppetKind): Guest {
  const root = new Group();
  // The house is dark, so the audience stays behind what happens on the stage.
  const look = PUPPET_LOOKS[kind];
  const dim = (color: string) => shade(color, -0.42);
  const [fur, dark, coat] = [dim(look.fur), dim(look.dark), dim(look.coat)];
  const face = kit.bake(`guest-head-${kind}`, () => {
    const group = new Group();
    group.add(kit.blob(kit.mat(shade(fur, -0.06)), 0.5, 0.46, 0.46, 0, 0, 0));
    for (const side of [-1, 1]) {
      if (kind === 'rabbit') {
        const ear = kit.blob(kit.mat(shade(fur, -0.06)), 0.13, 0.4, 0.08, side * 0.19, 0.6, 0);
        ear.rotation.z = -side * 0.16;
        group.add(ear);
      } else if (kind === 'fox' || kind === 'owl') {
        const ear = kit.rod(
          kit.mat(shade(fur, -0.06)),
          at(side * 0.28, 0.26, 0),
          at(side * 0.4, 0.66, 0),
          0.17,
          0.02,
        );
        group.add(ear);
      } else if (kind === 'frog')
        group.add(kit.blob(kit.mat(shade(fur, -0.06)), 0.2, 0.2, 0.18, side * 0.25, 0.38, 0));
      else if (kind === 'hedgehog')
        group.add(kit.blob(kit.mat(fur), 0.1, 0.1, 0.06, side * 0.38, 0.28, -0.1));
      else
        group.add(
          kit.blob(
            kit.mat(shade(fur, -0.06)),
            kind === 'mouse' ? 0.28 : 0.19,
            kind === 'mouse' ? 0.28 : 0.19,
            0.09,
            side * 0.4,
            0.36,
            0,
          ),
        );
    }
    if (kind === 'hedgehog')
      for (let ring = 0; ring < 5; ring++)
        for (let index = 0; index < 11; index++) {
          const turn = (index / 10 - 0.5) * Math.PI;
          const lift = -0.4 + ring * 0.38;
          const out = at(
            Math.sin(turn) * Math.cos(lift),
            Math.sin(lift),
            Math.cos(turn) * Math.cos(lift),
          );
          group.add(
            kit.rod(
              kit.mat(index % 2 ? dark : shade(dark, 0.2)),
              out.clone().multiplyScalar(0.44),
              out.clone().multiplyScalar(0.64),
              0.06,
              0.01,
            ),
          );
        }
    return group;
  });
  // The head turns about the neck.
  face.position.y = -HEAD_AT;
  const head = new Group();
  head.position.y = HEAD_AT;
  head.add(face);
  const back = kit.bake(`guest-${kind}`, () => {
    const group = new Group();
    group.add(kit.blob(kit.mat(shade(coat, -0.12)), 0.6, 0.62, 0.45, 0, -0.62, 0));
    // The back of a theatre chair.
    const chair = new Shape();
    chair.moveTo(-0.72, -2.2);
    chair.lineTo(-0.72, -0.75);
    chair.quadraticCurveTo(0, -0.28, 0.72, -0.75);
    chair.lineTo(0.72, -2.2);
    const seat = new Mesh(
      new ExtrudeGeometry(chair, {
        depth: 0.12,
        bevelEnabled: true,
        bevelSize: 0.05,
        bevelThickness: 0.05,
        bevelSegments: 2,
      }),
      kit.mat('#5d1128'),
    );
    seat.position.z = 0.5;
    group.add(seat);
    return group;
  });
  root.add(back, head);
  const paws = [-1, 1].map((side) => {
    const paw = kit.bake(`paw-${kind}`, () => {
      const group = new Group();
      group.add(
        kit.rod(kit.mat(shade(coat, -0.12)), at(0, -0.6, 0), at(0, -0.12, 0), 0.13, 0.12),
        kit.blob(kit.mat(shade(fur, -0.06)), 0.15, 0.15, 0.13, 0, 0, 0),
      );
      return group;
    });
    paw.position.set(side * 0.62, -0.75, -0.3);
    root.add(paw);
    return paw;
  });
  return { root, head, paws };
}

/** A nightcap for a head: a warm brim, and the tip with its bobble hangs down to one side. */
export function nightcap(kit: Kit, color: string, side: 1 | -1): Mesh {
  const cap = kit.bake(`nightcap-${color}-${side}`, () => {
    const group = new Group();
    const cloth = kit.mat(shade(color, -0.12));
    const wool = kit.mat('#f3e4cb');
    const bends = [at(0, 0.2, 0), at(side * 0.1, 0.44, 0), at(side * 0.34, 0.56, 0), at(side * 0.6, 0.4, 0.04)]; // prettier-ignore
    const wide = [0.37, 0.26, 0.15, 0.06];
    group.add(kit.blob(wool, 0.44, 0.13, 0.42, 0, 0.2, 0));
    for (let n = 0; n < 3; n++) {
      group.add(kit.rod(cloth, bends[n]!, bends[n + 1]!, wide[n]!, wide[n + 1]!));
      group.add(kit.blob(cloth, wide[n + 1]!, wide[n + 1]!, wide[n + 1]!, ...bends[n + 1]!.toArray())); // prettier-ignore
    }
    group.add(kit.blob(wool, 0.12, 0.12, 0.12, side * 0.64, 0.33, 0.05));
    return group;
  });
  cap.position.set(0, 0.36, 0.02);
  return cap;
}
