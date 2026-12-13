import type { AvatarSpec } from '@feenland/ui';
import {
  DirectionalLight,
  NeutralToneMapping,
  PMREMGenerator,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { disposeTree } from '../stage';
import { Kit } from '../toy-kit';
import { buildBuddy } from './person/buddy';
import { buildPerson, type Person } from './person/person';
import type { AvatarKit } from './rig/avatar-kit';

/**
 * How a picture frames the avatar: `head` and shoulders, the `torso` with the head, the whole `body`, the `legs` from the waist down, the `feet`, the
 * `back` (to show a fairy's wings), the rider with their baby `dragon` sitting beside them, or
 * the rider's baby dragon on its own, close up (`buddy`, for choosing one).
 */
export type AvatarFraming =
  | 'head'
  | 'torso'
  | 'body'
  | 'legs'
  | 'feet'
  | 'back'
  | 'dragon'
  | 'buddy';

/** Where the camera stands and what it looks at, for each framing. */
const SHOTS: Readonly<
  Record<
    AvatarFraming,
    { eye: readonly [number, number, number]; at: readonly [number, number, number]; fov: number }
  >
> = {
  head: { eye: [0.55, 1.04, 2.5], at: [0, 0.93, 0], fov: 16.5 },
  body: { eye: [1.0, 1.05, 3.9], at: [0, 0.68, 0], fov: 24 },
  torso: { eye: [0.75, 0.92, 2.8], at: [0, 0.76, 0], fov: 22 },
  legs: { eye: [0.8, 0.62, 2.6], at: [0, 0.27, 0], fov: 19 },
  feet: { eye: [0.7, 0.45, 2.1], at: [0, 0.13, 0.02], fov: 17 },
  back: { eye: [-1.3, 1.15, -3.4], at: [0, 0.72, 0], fov: 25 },
  dragon: { eye: [1.3, 1.1, 4.3], at: [0.3, 0.58, 0.05], fov: 25 },
  buddy: { eye: [0.75, 0.85, 3.5], at: [0.02, 0.56, 0], fov: 22 },
};

/** Where the baby dragon sits beside its rider, as on the creator's stand. */
const BUDDY_AT = [0.6, 0, 0.12] as const;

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
  private person: Person | null = null;
  private drawn = 0;

  constructor(
    private readonly parts: AvatarKit,
    private readonly size = 256,
  ) {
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
    // Soft light from all round (a small studio), a warm key and a cool rim from behind.
    const studio = new PMREMGenerator(this.renderer);
    this.scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.62;
    studio.dispose();
    const sun = new DirectionalLight('#fff3e0', 2.2);
    sun.position.set(2.5, 5, 5);
    const rim = new DirectionalLight('#d6c8ff', 1.3);
    rim.position.set(-3, 3, -4);
    this.scene.add(sun, rim);
  }

  /**
   * True once the browser took the GL context away (iOS does under memory pressure or with
   * too many contexts). Nothing drawn then is real: the canvas keeps showing its last picture.
   */
  get lost(): boolean {
    return this.renderer.getContext().isContextLost();
  }

  /** A PNG data URL of the avatar in that framing; throws once the context is lost. */
  draw(spec: AvatarSpec, framing: AvatarFraming): string {
    if (this.lost) throw new Error('The avatar renderer lost its GL context');
    const shot = SHOTS[framing];
    // One person is dressed again for every picture: quicker than building a new one.
    if (this.person) this.person.set(spec);
    else {
      this.person = buildPerson(this.kit, this.parts, spec);
      this.scene.add(this.person.body);
    }
    const person = this.person;
    const alone = framing === 'buddy';
    const buddy =
      spec.kind === 'rider' && (alone || framing === 'dragon') ? buildBuddy(spec) : null;
    person.body.visible = !alone;
    person.still(0.3);
    person.wings.forEach((wing, index) => (wing.rotation.y = (index < 2 ? -1 : 1) * 0.42));
    person.body.rotation.y = framing === 'back' ? 0 : 0.18;
    if (buddy) {
      if (alone) buddy.root.position.set(0, 0, 0);
      else buddy.root.position.set(...BUDDY_AT);
      buddy.root.rotation.y = alone ? -0.3 : -0.45;
      buddy.root.scale.setScalar(0.6);
      buddy.update(0.6, false, true);
      this.scene.add(buddy.root);
    }
    this.camera.fov = shot.fov;
    this.camera.position.set(...shot.eye);
    this.camera.lookAt(...shot.at);
    this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);
    const picture = this.canvas.toDataURL('image/png');
    if (buddy) {
      buddy.root.removeFromParent();
      disposeTree(buddy.root);
    }
    // Lost while drawing: the picture is the previous one, not this avatar.
    if (this.lost) throw new Error('The avatar renderer lost its GL context');
    // Start a fresh kit now and then, so a long session of changes does not pile up shapes.
    if (++this.drawn % 400 === 0) {
      person.dispose();
      this.person = null;
      this.kit.dispose();
      this.kit = new Kit();
    }
    return picture;
  }

  dispose() {
    this.person?.dispose();
    this.kit.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
