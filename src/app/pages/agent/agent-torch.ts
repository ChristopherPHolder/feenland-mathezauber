import { Color, type MeshStandardMaterial } from 'three';
import { smooth } from '../../shared/three/motion';
import { LightPool } from '../../shared/three/light-pool';
import type { Spread } from '../../shared/three/spread';
import type { Layout } from './agent-layout';
import { LOOK } from './agent-look';
import { creep, flicker, TAIL, torchPool } from './agent-torch-pool';

/**
 * The time as a torch that runs down: its pool of light on the wall shrinks and flickers, and the
 * chameleon takes on the colour of the boards behind it, until only its eyes are left.
 */
export class Torch {
  readonly pool = new LightPool({ dark: '#080a22', warm: '#ffd08a', soft: 0.32 });
  private readonly hides = {
    uCreep: { value: TAIL },
    uBoard: { value: 1 },
    uWall: { value: new Color(LOOK.wall) },
    uWall2: { value: new Color(LOOK.wall2) },
  };
  private at?: Layout;

  /** Everything painted with this material can take on the colour of the wall. */
  camouflage(material: MeshStandardMaterial) {
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.hides);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vHide;')
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvHide = vec2(position.x + sin(position.y * 2.6) * 0.22, (modelMatrix * vec4(position, 1.0)).x);',
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec2 vHide;\nuniform float uCreep, uBoard;\nuniform vec3 uWall, uWall2;',
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          {
            // The boards go on across it, one light, one dark.
            float board = vHide.y * 1.047 / uBoard + 0.5;
            vec3 wall = mod(floor(board), 2.0) < 0.5 ? uWall2 : uWall;
            float gap = abs(fract(board) - 0.5) > 0.485 ? 0.5 : 1.0;
            diffuseColor.rgb = mix(diffuseColor.rgb, wall * gap, smoothstep(uCreep - 0.35, uCreep + 0.35, vHide.x) * 0.94);
          }`,
        );
    };
    material.customProgramCacheKey = () => 'agent-camouflage';
  }

  /** `board` is the width of a board of the wall, in units. */
  place(at: Layout, around: Spread, board: number) {
    this.at = at;
    this.pool.around = around;
    this.hides.uBoard.value = board;
  }

  update(gone: number, t: number, calm: boolean) {
    const { at, pool, hides } = this;
    hides.uCreep.value = creep(gone);
    if (!at) return;
    const { x, y, r } = torchPool(at, gone);
    const weak = calm ? 0 : flicker(gone, t);
    const sway = calm ? 0 : at.perch.size * 0.03;
    const shown = smooth(gone * 3.5);
    pool.light(0, x + Math.sin(t * 0.9) * sway, y + Math.sin(t * 1.3) * sway, r * (1 - weak * 0.2));
    pool.shine(0.78 * shown, 0.32 * shown * (1 - weak));
  }

  dispose() {
    this.pool.geometry.dispose();
    this.pool.material.dispose();
  }
}
