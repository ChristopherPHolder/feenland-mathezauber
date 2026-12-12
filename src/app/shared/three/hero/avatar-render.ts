import type { AvatarSpec } from '@feenland/ui';
import {
  AmbientLight,
  DirectionalLight,
  HemisphereLight,
  NeutralToneMapping,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three';
import { disposeTree } from '../stage';
import { Kit } from '../toy-kit';
import { buildBuddy } from './person/buddy';
import { buildPerson } from './person/person';

/**
 * How a picture frames the avatar: `head` and shoulders, the `torso` with the head, the whole `body`, the `legs` from the waist down, the `feet`, the
 * `back` (to show a fairy's wings) or the rider with their baby `dragon` sitting beside them.
 */
export type AvatarFraming = 'head' | 'torso' | 'body' | 'legs' | 'feet' | 'back' | 'dragon';

/** Where the camera stands and what it looks at, for each framing. */
const SHOTS: Readonly<
  Record<
    AvatarFraming,
    { eye: readonly [number, number, number]; at: readonly [number, number, number]; fov: number }
  >
> = {
  head: { eye: [0.55, 1.3, 2.1], at: [0, 1.13, 0], fov: 17 },
  body: { eye: [1.0, 1.15, 3.9], at: [0, 0.74, 0], fov: 25 },
  torso: { eye: [0.75, 1.0, 2.7], at: [0, 0.84, 0], fov: 21 },
  legs: { eye: [0.8, 0.75, 2.7], at: [0, 0.4, 0], fov: 20 },
  feet: { eye: [0.7, 0.55, 2.1], at: [0, 0.16, 0.02], fov: 17 },
  back: { eye: [-1.3, 1.25, -3.2], at: [0, 0.82, 0], fov: 25 },
  dragon: { eye: [1.3, 1.2, 4.2], at: [0.28, 0.6, 0.05], fov: 25 },
};

/** Where the baby dragon sits beside its rider, as on the creator's stand. */
const BUDDY_AT = [0.52, 0, 0.12] as const;

/**
 * Draws avatar pictures off screen with one shared WebGL canvas: the child in 3D, framed for
 * a portrait or an option card, on a clear background. Shapes and colours are kept in one kit
 * between pictures, so the next picture of the same child is quick.
 */
export class AvatarRenderer {
  private readonly canvas = document.createElement('canvas');
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(20, 1, 0.05, 30);
  private kit = new Kit();
  private drawn = 0;

  constructor(private readonly size = 256) {
    this.canvas.width = size;
    this.canvas.height = size;
    this.renderer = new WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    this.renderer.setSize(size, size, false);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.scene.add(new HemisphereLight('#fff8fd', '#cfe8d8', 1.5));
    this.scene.add(new AmbientLight('#fffefb', 0.35));
    const sun = new DirectionalLight('#fff3e0', 2.3);
    sun.position.set(2.5, 5, 5);
    const rim = new DirectionalLight('#d6c8ff', 1.3);
    rim.position.set(-3, 3, -4);
    this.scene.add(sun, rim);
  }

  /** A PNG data URL of the avatar in that framing. */
  draw(spec: AvatarSpec, framing: AvatarFraming): string {
    const shot = SHOTS[framing];
    const person = buildPerson(this.kit, spec);
    const buddy = spec.kind === 'rider' && framing === 'dragon' ? buildBuddy(spec) : null;
    person.live(0.6, true, 0);
    // The wand is held up for the whole body; in a head picture it would hide the face.
    const wand = person.wandHand && framing !== 'head';
    person.arms.forEach((arm, index) => {
      arm.rotation.set(index && wand ? -0.35 : 0, 0, (index ? 1 : -1) * 0.16);
    });
    person.elbows.forEach((elbow, index) => {
      elbow.rotation.x = index && wand ? -1.25 : -0.15;
    });
    person.wings.forEach((wing, index) => (wing.rotation.y = (index < 2 ? -1 : 1) * 0.42));
    person.body.rotation.y = framing === 'back' ? 0 : 0.18;
    this.scene.add(person.body);
    if (buddy) {
      buddy.root.position.set(...BUDDY_AT);
      buddy.root.rotation.y = -0.45;
      buddy.root.scale.setScalar(0.62);
      buddy.update(0.6, false, true);
      this.scene.add(buddy.root);
    }
    this.camera.fov = shot.fov;
    this.camera.position.set(...shot.eye);
    this.camera.lookAt(...shot.at);
    this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);
    const picture = this.canvas.toDataURL('image/png');
    person.body.removeFromParent();
    if (buddy) {
      buddy.root.removeFromParent();
      disposeTree(buddy.root);
    }
    // Start a fresh kit now and then, so a long session of changes does not pile up shapes.
    if (++this.drawn % 400 === 0) {
      this.kit.dispose();
      this.kit = new Kit();
    }
    return picture;
  }

  dispose() {
    this.kit.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
