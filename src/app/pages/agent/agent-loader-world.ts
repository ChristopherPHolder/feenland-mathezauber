import { Color, Group, HemisphereLight, type MeshStandardMaterial } from 'three';
import { made } from '../../shared/bits/bits-solid';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { darker, dressBits, skinBits } from './agent-pictures';

const DEG = Math.PI / 180;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
/** One colour after the other, each for so many seconds. */
export const SKINS = ['#6cc04a', '#ffcf33', '#ff8fb8', '#4a90e2', '#ff9331', '#9b6bdc'] as const;
export const EACH = 0.9;
/** Between which two colours it is now, and how far on its way; it stays on each for a moment. */
export function skinAt(t: number): readonly [from: number, to: number, share: number] {
  const n = Math.floor(t / EACH);
  const share = Math.max(0, ((t / EACH) % 1) - 0.55) / 0.45;
  return [n % SKINS.length, (n + 1) % SKINS.length, share];
}

/** The loading scene of Agent Chameleon: it sits there and cannot decide on a colour. */
export class AgentLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly agent = new Group();
  private readonly skin: MeshStandardMaterial;
  private readonly to = new Color();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 24, toneMapping: 'neutral' });
    const { scene, sun, fill, kit, agent } = this;
    sun.position.set(-4, 9, 6);
    sun.intensity = 1.9;
    fill.intensity = 0.5;
    this.skin = kit.painted.clone();
    const body = made(kit, 'skin', () => skinBits('#ffffff', darker('#ffffff', 0.72)));
    body.material = this.skin;
    agent.add(
      body,
      made(kit, 'dress', () => dressBits()),
    );
    scene.add(agent, new HemisphereLight('#f2f4ff', '#5a5490', 1.6));
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.9) / 7, (floor - height * 0.05) / 5);
    const far = height / 2 / (room * half);
    camera.position.set(0, far * 0.12, far * 0.99);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(width, height, 0, height / 2 + room * 0.6 - floor, width, height);
  }

  protected update(_: number, t: number) {
    const [from, to, share] = this.calm ? [0, 0, 0] : skinAt(t);
    this.skin.color.set(SKINS[from]!).lerp(this.to.set(SKINS[to]!), share);
    const hop = this.calm ? 0 : Math.sin(share * Math.PI);
    this.agent.position.set(-0.4, hop * 0.4, 0);
    this.agent.rotation.y = this.calm ? 0 : Math.sin(t * 1.1) * 0.25;
    this.agent.scale.set(1 + hop * 0.06, 1 - hop * 0.04, 1);
  }

  override dispose() {
    super.dispose();
    this.skin.dispose();
    this.kit.dispose();
  }
}
