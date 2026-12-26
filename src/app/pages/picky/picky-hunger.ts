import { Color, type MeshStandardMaterial } from 'three';
import { approach } from '../../shared/three/motion';
import { HUNGER, hungerTop } from './picky-looks';

/** How long the mouth stays open when the time is up. */
export const GROWLS = 1.4;

/**
 * The hunger of the guests: while the time runs out waves of heat rise from the tummy up to the ears,
 * like in a thermometer, and the tummy rumbles more and more often. One material for all of them.
 */
export class Hunger {
  readonly material: MeshStandardMaterial;
  /** How much the tummy shakes right now, 0 to about 0.06. */
  rumble = 0;
  /** A rumble has begun in this frame. */
  begins = false;
  /** How hungry they look, 0 to 1. */
  near = 0;
  private readonly uniforms = {
    uTop: { value: hungerTop(null) },
    uTime: { value: 0 },
    uHot: { value: new Color(HUNGER.hot) },
  };
  private beat = 0;

  constructor(painted: MeshStandardMaterial) {
    this.material = painted.clone();
    this.material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vPlace;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = position.xy;');
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
#define STEP ${HUNGER.step}
#define WAVE ${HUNGER.wave}
#define COVER ${HUNGER.cover}
varying vec2 vPlace;
uniform float uTop;
uniform float uTime;
uniform vec3 uHot;`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float below = uTop + sin(vPlace.x * 7.0 + uTime * 2.0) * 0.03 - vPlace.y;
          float wave = abs(mod(below, STEP) - STEP * 0.5);
          float hot = step(0.0, below) * (1.0 - smoothstep(WAVE * 0.5 - 0.012, WAVE * 0.5 + 0.012, wave));
          diffuseColor.rgb = mix(diffuseColor.rgb, uHot, hot * COVER);`,
        );
    };
  }
  /** `growls` while the time is just up. */
  update(near: number | null, growls: boolean, dt: number, t: number, calm: boolean) {
    const { uTop, uTime } = this.uniforms;
    const goal = hungerTop(growls ? 1 : near);
    uTop.value = calm ? goal : approach(uTop.value, goal, goal < uTop.value ? 3.2 : 4, dt);
    uTime.value = calm ? 0 : t;
    this.near = near ?? 0;
    this.begins = false;
    this.rumble = 0;
    if (near === null || calm) return;
    // Seldom and softly at first; in the end one after the other.
    const before = this.beat;
    this.beat = (this.beat + dt * (0.16 + near * 0.75)) % 1;
    this.begins = this.beat < before;
    const lasts = 0.3 + near * 0.25;
    if (this.beat > lasts) return;
    const swell = Math.sin((this.beat / lasts) * Math.PI);
    this.rumble = Math.sin(t * 27) * swell * (0.012 + near * 0.042);
  }
  dispose() {
    this.material.dispose();
  }
}
