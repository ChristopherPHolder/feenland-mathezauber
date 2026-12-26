import { Group, Mesh, MeshBasicMaterial, type MeshStandardMaterial } from 'three';
import type { Kit } from '../../shared/three/toy-kit';
import { HAND } from './hotel-seep';

/** Leaves out what has not come through the wall yet; the edge is wavy and glows. */
const CUT = `
  float seep = uReach - distance(vSeep, uHand) + sin(vSeep.y * 7.0 + uWave) * 0.07 + sin(vSeep.x * 6.0 - uWave * 1.3) * 0.07;
  if (seep < 0.0) discard;`;

/**
 * The sheet of the guests. It can be cut off around one hand, for the guest who is on the way through
 * the wall, and it is see-through without showing its own back.
 */
export class Sheet {
  readonly material: MeshStandardMaterial;
  /** Drawn first and not seen: only the front of the guest is see-through. */
  private readonly front = new MeshBasicMaterial({ colorWrite: false });
  private readonly cut = {
    uReach: { value: 99 },
    uWave: { value: 0 },
    uHand: { value: [HAND.x, -HAND.y] },
  };

  constructor(kit: Kit) {
    this.material = kit.painted.clone();
    this.material.transparent = true;
    this.material.emissive.set('#8f8ab8');
    this.material.emissiveIntensity = 0.18;
    for (const material of [this.material, this.front]) {
      const glows = material === this.material;
      material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, this.cut);
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec2 vSeep;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSeep = position.xy;');
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            '#include <common>\nvarying vec2 vSeep;\nuniform float uReach, uWave;\nuniform vec2 uHand;',
          )
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>\n{${CUT}\n${glows ? 'diffuseColor.rgb = mix(vec3(0.78, 0.66, 1.0), diffuseColor.rgb, smoothstep(0.0, 0.3, seep));' : ''}}`,
          );
      };
      material.customProgramCacheKey = () => `hotel-sheet-${glows}`;
    }
  }

  /** A guest made of these meshes, of which one shows at a time (the second one yawns). */
  dress(...meshes: readonly Mesh[]): Group {
    const guest = new Group();
    for (const mesh of meshes) {
      const face = new Group();
      const front = mesh.clone();
      front.material = this.front;
      front.renderOrder = 1;
      mesh.material = this.material;
      mesh.renderOrder = 2;
      face.add(front, mesh);
      guest.add(face);
    }
    return guest;
  }

  /** `reach` is how far around the hand it is there. */
  show(reach: number, opacity: number, wave: number) {
    this.cut.uReach.value = reach;
    this.cut.uWave.value = wave;
    this.material.opacity = opacity;
  }

  dispose() {
    this.material.dispose();
    this.front.dispose();
  }
}
