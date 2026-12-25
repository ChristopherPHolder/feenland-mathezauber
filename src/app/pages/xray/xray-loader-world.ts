import { Group, HemisphereLight, Mesh } from 'three';
import { made, solid } from '../../shared/bits/bits-solid';
import { roundRect } from '../../shared/three/heap';
import { clamp01, smooth } from '../../shared/three/motion';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { FILM, ROOM } from './xray-looks';
import { glimBits, PHOTO_CARDS } from './xray-room';

const DEG = Math.PI / 180;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
/** Doctor Glim flies along all the cards and back in this time. */
export const FLIGHT_SECONDS = 6.4;
const GAP = 4.5;
const [WIDE, HIGH] = [4, 4.2];

/** Where the firefly is at this share of its flight: over which card (0 to 2, in between too). */
export const glimAt = (share: number): number => 1 - Math.cos(share * Math.PI * 2);
/** How far a card is turned to its photo: turned on the way there, turned back on the way home. */
export function turnAt(card: number, share: number): number {
  // The moments at which the firefly is right over this card, on both ways.
  const there = Math.acos(1 - Math.min(2, Math.max(0, card))) / (Math.PI * 2);
  // The last card is met once, where the firefly turns round: it stays turned for a while.
  const back = Math.max(1 - there, there + 0.24);
  const turning = 0.11;
  const over = (moment: number) => smooth(clamp01((share - moment) / turning));
  // The first card is met at the seam of the loop: it turns right after it.
  if (card === 0) return over(0.02) - over(0.85);
  return over(there) - over(back);
}

/**
 * The loading scene of The X-ray Clinic: a fish, a hand and a cat. Doctor Glim flies along, and in its
 * light each picture turns into an X-ray photo.
 */
export class XrayLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly body = new Group();
  private readonly cards: readonly Group[];
  private readonly glim: Mesh;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 24, toneMapping: 'neutral' });
    const { scene, sun, fill, body, kit } = this;
    sun.position.set(-5, 9, 12);
    sun.intensity = 1.9;
    fill.intensity = 0.8;
    const slab = (color: string, w: number, h: number, thick: number) =>
      new Mesh(solid(roundRect(w, h, 0.36), thick, 0.05), kit.mat(color));
    this.cards = PHOTO_CARDS.map(({ front, back }, n) => {
      const card = new Group();
      const edge = slab(ROOM.ring, WIDE, HIGH, 0.24);
      edge.position.z = -0.12;
      const paper = slab(ROOM.paper, WIDE - 0.4, HIGH - 0.4, 0.06);
      paper.position.z = 0.1;
      const picture = made(kit, `front ${n}`, () => front);
      picture.position.z = 0.16;
      const behind = new Group();
      behind.rotation.y = Math.PI;
      const film = slab(FILM.dark, WIDE - 0.4, HIGH - 0.4, 0.06);
      film.position.z = 0.18;
      const photo = made(kit, `back ${n}`, () => back);
      photo.position.z = 0.24;
      behind.add(film, photo);
      card.add(edge, paper, picture, behind);
      card.position.x = (n - 1) * GAP;
      body.add(card);
      return card;
    });
    this.glim = made(kit, 'glim', () => glimBits);
    body.add(this.glim);
    scene.add(new HemisphereLight('#ffffff', '#cfe6ea', 2), body);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.86) / (GAP * 2 + WIDE), (floor - height * 0.05) / 7.6);
    const far = height / 2 / (room * half);
    camera.position.set(0, far * 0.08, far);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(width, height, 0, height / 2 + room * 3 - floor, width, height);
  }

  protected update(_: number, t: number) {
    const { calm, cards, glim } = this;
    const share = calm ? 0.25 : (t / FLIGHT_SECONDS) % 1;
    const over = glimAt(share);
    cards.forEach((card, n) => {
      const turn = turnAt(n, share);
      card.rotation.y = turn * Math.PI;
      card.position.y = calm ? 0 : Math.sin(turn * Math.PI) * 0.3 + Math.sin(t * 1.3 + n) * 0.05;
    });
    glim.position.set((over - 1) * GAP, 3.35 + (calm ? 0 : Math.sin(t * 5) * 0.14), 0.9);
    glim.scale.setScalar(1.25);
    glim.rotation.z = calm ? 0 : -Math.sin(share * Math.PI * 2) * 0.2;
  }

  override dispose() {
    super.dispose();
    this.kit.dispose();
  }
}
