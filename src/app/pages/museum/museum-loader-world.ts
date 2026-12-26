import { Color, Group, HemisphereLight, Mesh, MeshStandardMaterial } from 'three';
import { smooth } from '../../shared/three/motion';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';

const DEG = Math.PI / 180;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
/** A day goes by backwards in this time. */
export const DAY_SECONDS = 4.8;
/** The clock's face, and how far away the sun and the moon go round it. */
const FACE = 2.5;
const [WIDE, HIGH] = [4.7, 3.1];

/** Where the sun is (the moon is opposite), as an angle: it goes the wrong way round. */
export const sunAt = (t: number): number => Math.PI / 2 + (t / DAY_SECONDS) * Math.PI * 2;
/** How bright the day is: 1 with the sun on top, 0 with the moon there. */
export const dayAt = (t: number): number => smooth((Math.sin(sunAt(t)) + 1) / 2);

/**
 * The loading scene of The Time Museum: a big brass clock whose hands run backwards, with the sun and
 * the moon going round it.
 */
export class MuseumLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly face = new MeshStandardMaterial({ color: '#fff6df', roughness: 0.6 });
  private readonly day: Mesh;
  private readonly moon: Mesh;
  private readonly hands: readonly Group[];

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 24, toneMapping: 'neutral' });
    const { scene, sun, fill, kit, face } = this;
    sun.position.set(-5, 9, 12);
    sun.intensity = 1.8;
    fill.intensity = 0.8;
    const body = new Group();
    const plate = (
      color: string | MeshStandardMaterial,
      radius: number,
      deep: number,
      z: number,
    ) => {
      const one = new Mesh(kit.cylinder, typeof color === 'string' ? kit.mat(color) : color);
      one.scale.set(radius, deep, radius);
      one.rotation.x = Math.PI / 2;
      one.position.z = z;
      body.add(one);
    };
    plate('#a8660a', FACE + 0.42, 0.7, -0.2);
    plate('#e0b14a', FACE + 0.3, 0.7, 0);
    plate(face, FACE, 0.7, 0.08);
    for (let n = 0; n < 12; n++) {
      const turn = n * 30 * DEG;
      const mark = new Mesh(kit.ball, kit.mat('#24525e'));
      mark.scale.set(n % 3 ? 0.1 : 0.17, n % 3 ? 0.1 : 0.3, 0.08);
      mark.position.set(Math.sin(turn) * FACE * 0.82, Math.cos(turn) * FACE * 0.82, 0.48);
      mark.rotation.z = -turn;
      body.add(mark);
    }
    this.hands = [1.25, 1.85].map((long, n) => {
      const hand = new Group();
      const bar = new Mesh(kit.ball, kit.mat(n ? '#24525e' : '#b5384a'));
      bar.scale.set(n ? 0.12 : 0.19, long / 2, 0.08);
      bar.position.set(0, long / 2 - 0.15, 0.56 + n * 0.1);
      hand.add(bar);
      body.add(hand);
      return hand;
    });
    const knob = new Mesh(kit.ball, kit.mat('#e0b14a'));
    knob.scale.setScalar(0.24);
    knob.position.z = 0.68;
    this.day = new Mesh(kit.ball, kit.mat('#ffd23e', { emissive: '#ffb400', emissiveIntensity: 0.6 })); // prettier-ignore
    this.moon = new Mesh(kit.ball, kit.mat('#dfe6ff', { emissive: '#8c9ad8', emissiveIntensity: 0.5 })); // prettier-ignore
    this.day.scale.setScalar(0.78);
    this.moon.scale.setScalar(0.62);
    body.add(knob, this.day, this.moon);
    scene.add(new HemisphereLight('#ffffff', '#b9dcd9', 2), body);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.86) / (WIDE * 2 + 2), (floor - height * 0.05) / 8.2);
    const far = height / 2 / (room * half);
    camera.position.set(0, far * 0.06, far);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(width, height, 0, height / 2 + room * 4.1 - floor, width, height);
  }

  protected update(_: number, t: number) {
    const { calm, hands, face } = this;
    const at = calm ? DAY_SECONDS * 0.125 : t;
    const turn = sunAt(at);
    this.day.position.set(Math.cos(turn) * WIDE, Math.sin(turn) * HIGH, 0);
    this.moon.position.set(-Math.cos(turn) * WIDE, -Math.sin(turn) * HIGH, 0);
    face.color.copy(NIGHT).lerp(DAY, dayAt(at));
    hands[0]!.rotation.z = turn * 1 - Math.PI / 2 + 60 * DEG;
    hands[1]!.rotation.z = (turn - Math.PI / 2) * 6;
  }

  override dispose() {
    super.dispose();
    this.face.dispose();
    this.kit.dispose();
  }
}
const NIGHT = new Color('#b9c6ea');
const DAY = new Color('#fff6df');
