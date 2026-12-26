import {
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  SphereGeometry,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TextLabel } from '../../shared/three/labels';
import { hasBrick, WallMarks } from './wall-frame';
import { Brick, BRICK, INK, lambert, PINK } from './wall-models';

/** The ink of a sign: pink for "add these", blue in a times wall, violet between twins. */
const SIGN_INK = { add: PINK, times: '#1c4f91', equal: '#6a2fb0' } as const;

/**
 * What stands on a wall besides its bricks: the signs in the mortar, a bow on each twin, the
 * crown on a brick that is always the same, and the board with the number wanted at the top.
 * Everything is made once and moved, so a new wall costs nothing.
 */
export class WallExtras {
  readonly group = new Group();
  private readonly signs: { mesh: Mesh<BufferGeometry, MeshBasicMaterial>; shown: string }[] = [];
  private readonly signGeometry = new PlaneGeometry(0.46, 0.46);
  private readonly signLabels = new Map<string, TextLabel>();
  private readonly bows: Mesh[];
  private readonly crown: Mesh;
  private readonly board = new Group();
  private readonly boardLabel = new TextLabel('', { ink: INK, width: 256, height: 144 });

  constructor() {
    const ribbon = lambert('#9a5cf0');
    const bow = bowGeometry();
    this.bows = [0, 1].map(() => new Mesh(bow, ribbon));
    this.crown = new Mesh(crownGeometry(), lambert('#ffcf3a'));
    (this.crown.material as MeshLambertMaterial).emissive.set('#6b4a00');
    for (const mesh of [...this.bows, this.crown]) {
      mesh.castShadow = true;
      mesh.visible = false;
    }
    const wood = new Mesh(new RoundedBoxGeometry(1.75, 0.95, 0.2, 3, 0.1), lambert('#ffcf4a'));
    wood.castShadow = true;
    const face = new Mesh(
      new PlaneGeometry(1.55, 0.87),
      new MeshBasicMaterial({ map: this.boardLabel.texture, transparent: true, depthWrite: false }),
    );
    face.position.z = 0.107;
    face.renderOrder = 4;
    // The point underneath says which brick the number is for.
    const point = new Mesh(new ConeGeometry(0.2, 0.26, 4), lambert('#c98a12'));
    point.rotation.x = Math.PI;
    point.position.y = -0.58;
    this.board.add(wood, face, point);
    this.board.visible = false;
    this.group.add(this.board);
  }

  /** Puts everything where this wall needs it; `showSigns` is off once the wall stands. */
  place(bricks: readonly Brick[], marks: WallMarks | undefined, wish: string, showSigns: boolean) {
    const twins = marks ? bricks.filter((brick) => hasBrick(marks.twins, brick)) : [];
    this.bows.forEach((bow, index) => {
      const brick = twins[index];
      bow.visible = !!brick;
      if (!brick) return;
      if (bow.parent !== brick.block) brick.block.add(bow);
      bow.position.set(0, BRICK.h / 2 - 0.02, BRICK.d / 2 + 0.05);
    });
    const top = bricks.at(-1);
    this.crown.visible = !!marks?.crown && !!top;
    if (top && this.crown.parent !== top.block) top.block.add(this.crown);
    this.crown.position.set(0, BRICK.h / 2, 0);

    this.board.visible = !!top && !!wish;
    if (top) this.board.position.copy(top.root.position).add(BOARD);
    this.boardLabel.update(wish);

    const signs = (showSigns && marks?.signs) || [];
    signs.forEach((sign, index) => {
      const left = bricks.find((brick) => brick.row === sign.row && brick.col === sign.col);
      const { mesh } = this.sign(index);
      mesh.visible = !!left;
      if (!left) return;
      const ink = sign.equal ? 'equal' : marks!.times ? 'times' : 'add';
      this.write(index, sign.text, SIGN_INK[ink]);
      mesh.position
        .copy(left.root.position)
        .add(this.half)
        .setZ(BRICK.d / 2 + 0.12);
    });
    this.signs.slice(signs.length).forEach(({ mesh }) => (mesh.visible = false));
  }
  private readonly half = new Vector3((BRICK.w + BRICK.gap) / 2, 0, 0);

  /** The board hangs in the air and sways a little. */
  sway(t: number, calm: boolean) {
    this.board.rotation.z = calm ? 0 : Math.sin(t * 1.4) * 0.03;
  }

  /** Bows and crown sit on bricks: take them off before those bricks go. */
  release() {
    for (const mesh of [...this.bows, this.crown]) mesh.removeFromParent();
  }

  private sign(index: number) {
    let sign = this.signs[index];
    if (!sign) {
      const material = new MeshBasicMaterial({ transparent: true, depthWrite: false });
      sign = { mesh: new Mesh(this.signGeometry, material), shown: '' };
      sign.mesh.renderOrder = 4;
      this.signs[index] = sign;
      this.group.add(sign.mesh);
    }
    return sign;
  }

  private write(index: number, text: string, ink: string) {
    const sign = this.signs[index]!;
    const key = text + ink;
    if (sign.shown === key) return;
    let label = this.signLabels.get(key);
    if (!label) {
      const style = { ink, fill: '#ffffff', border: ink, radius: 0.5, width: 128, height: 128 };
      this.signLabels.set(key, (label = new TextLabel(text, style)));
    }
    sign.shown = key;
    sign.mesh.material.map = label.texture;
    sign.mesh.material.needsUpdate = true;
  }

  dispose() {
    this.release();
    for (const mesh of [this.bows[0]!, this.crown]) {
      mesh.geometry.dispose();
      (mesh.material as MeshLambertMaterial).dispose();
    }
    for (const label of this.signLabels.values()) label.texture.dispose();
    this.boardLabel.texture.dispose();
  }
}

/** Where the board hangs, seen from the top brick. */
const BOARD = new Vector3(0, BRICK.h / 2 + 0.78, 0.12);

/** Two loops and a knot. */
function bowGeometry(): BufferGeometry {
  const loop = (side: number) =>
    new ConeGeometry(0.17, 0.34, 12)
      .scale(1, 1, 0.6)
      .rotateZ((side * Math.PI) / 2)
      .translate(side * 0.17, 0, 0);
  const parts = [loop(1), loop(-1), new SphereGeometry(0.09, 10, 8)];
  const bow = mergeGeometries(parts)!;
  for (const part of parts) part.dispose();
  return bow;
}

/** A ring with five points. */
function crownGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [
    new CylinderGeometry(0.34, 0.31, 0.2, 20).translate(0, 0.1, 0),
    ...Array.from({ length: 5 }, (_, index) => {
      const angle = ((index + 0.25) / 5) * Math.PI * 2;
      return new ConeGeometry(0.11, 0.26, 8).translate(
        Math.cos(angle) * 0.25,
        0.31,
        Math.sin(angle) * 0.25,
      );
    }),
  ];
  const crown = mergeGeometries(parts)!;
  for (const part of parts) part.dispose();
  return crown;
}
