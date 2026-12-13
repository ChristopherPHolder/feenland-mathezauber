import {
  ACESFilmicToneMapping,
  AgXToneMapping,
  AxesHelper,
  CameraHelper,
  GridHelper,
  type Material,
  type Mesh,
  NeutralToneMapping,
  NoToneMapping,
  type Object3D,
  PerspectiveCamera,
  SkeletonHelper,
  type SkinnedMesh,
  type ToneMapping,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js';
import Stats from 'three/examples/jsm/libs/stats.module.js';
import type { Stage, StageInspector } from '../stage';

const TONE_MAPPINGS: Readonly<Record<string, ToneMapping>> = {
  none: NoToneMapping,
  neutral: NeutralToneMapping,
  agx: AgXToneMapping,
  aces: ACESFilmicToneMapping,
};

/**
 * A panel over a 3D world while developing (never in a production build, see `Stage`): frame
 * rate and draw calls, the look (tone mapping, exposure, environment), the lights and their
 * shadow, and helpers: a free camera, skeletons, the shadow's box, wireframe, a grid.
 *
 * Open any page with `?three` once; it stays on for the browser tab. `?three=off` ends it.
 */
export function inspectStage(stage: Stage, host: HTMLElement): StageInspector {
  const { renderer, scene, sun, fill } = stage;

  // On the page and not in the world's host, whose styles are written for one canvas.
  const stats = new Stats();
  stats.dom.style.cssText = 'position:fixed;left:0;bottom:0;z-index:10000;opacity:0.9';
  host.ownerDocument.body.append(stats.dom);

  const gui = new GUI({ title: stage.constructor.name, width: 280 });
  gui.domElement.style.zIndex = '10000';

  const frame = { calls: 0, triangles: 0, geometries: 0, textures: 0, pixelRatio: 1 };
  const meters = gui.addFolder('Frame');
  for (const key of Object.keys(frame) as (keyof typeof frame)[])
    meters.add(frame, key).listen().disable();
  meters.add(stage, 'adaptive').name('adaptive quality');

  const look = gui.addFolder('Look');
  const repaint = () =>
    scene.traverse((child) => {
      const material = (child as Mesh).material as Material | Material[] | undefined;
      for (const one of [material].flat()) if (one) one.needsUpdate = true;
    });
  const tone = {
    mapping:
      Object.keys(TONE_MAPPINGS).find((key) => TONE_MAPPINGS[key] === renderer.toneMapping) ??
      'none',
  };
  look.add(tone, 'mapping', Object.keys(TONE_MAPPINGS)).onChange((key: string) => {
    renderer.toneMapping = TONE_MAPPINGS[key] ?? NoToneMapping;
    repaint();
  });
  look.add(renderer, 'toneMappingExposure', 0.2, 2.5, 0.01).name('exposure');
  look.add(scene, 'environmentIntensity', 0, 2, 0.01).name('environment');

  const lights = gui.addFolder('Lights');
  lights.add(sun, 'intensity', 0, 6, 0.05).name('sun');
  lights.addColor(sun, 'color').name('sun colour');
  for (const axis of ['x', 'y', 'z'] as const)
    lights.add(sun.position, axis, -20, 20, 0.1).name(`sun ${axis}`);
  lights.add(fill, 'intensity', 0, 4, 0.05).name('fill');
  lights.addColor(fill, 'color').name('fill colour');
  lights.add(sun.shadow, 'radius', 0, 8, 0.1).name('shadow softness');
  lights.add(sun.shadow, 'bias', -0.005, 0.005, 0.0001).name('shadow bias');
  lights.add(sun.shadow, 'normalBias', 0, 0.1, 0.001).name('shadow normal bias');
  lights.close();

  // Helpers are made when first switched on and dropped when switched off.
  const made = new Map<string, Object3D[]>();
  const helper = (name: string, on: boolean, build: () => Object3D[]) => {
    for (const old of made.get(name) ?? []) {
      old.removeFromParent();
      (old as Partial<{ dispose(): void }>).dispose?.();
    }
    made.delete(name);
    if (!on) return;
    const helpers = build();
    for (const one of helpers) one.userData['inspector'] = true;
    scene.add(...helpers);
    made.set(name, helpers);
  };

  let free: PerspectiveCamera | null = null;
  let orbit: OrbitControls | null = null;
  const flyFree = (on: boolean) => {
    orbit?.dispose();
    orbit = null;
    free = null;
    if (!on) return;
    free = stage.camera.clone();
    orbit = new OrbitControls(free, renderer.domElement);
    // Look where the world's camera looks, a few steps ahead of it.
    orbit.target.copy(stage.camera.getWorldDirection(orbit.target).multiplyScalar(4));
    orbit.target.add(stage.camera.position);
    orbit.update();
  };

  const tools = {
    'free camera': false,
    skeletons: false,
    'shadow box': false,
    wireframe: false,
    grid: false,
    'log scene': () => console.log(describe(scene)),
    'log settings': () =>
      console.log({
        toneMapping: tone.mapping,
        exposure: renderer.toneMappingExposure,
        environment: scene.environmentIntensity,
        sun: {
          intensity: sun.intensity,
          colour: `#${sun.color.getHexString()}`,
          at: sun.position.toArray(),
        },
        fill: { intensity: fill.intensity, colour: `#${fill.color.getHexString()}` },
        shadow: {
          radius: sun.shadow.radius,
          bias: sun.shadow.bias,
          normalBias: sun.shadow.normalBias,
        },
      }),
  };
  const helpers = gui.addFolder('Helpers');
  helpers.add(tools, 'free camera').onChange(flyFree);
  helpers.add(tools, 'skeletons').onChange((on: boolean) =>
    helper('skeletons', on, () => {
      // One helper per skeleton: an avatar's parts all share theirs.
      const roots = new Set<Object3D>();
      scene.traverse((child) => {
        const root = (child as SkinnedMesh).skeleton?.bones[0]?.parent;
        if (root) roots.add(root);
      });
      return [...roots].map((root) => new SkeletonHelper(root));
    }),
  );
  helpers
    .add(tools, 'shadow box')
    .onChange((on: boolean) => helper('shadow', on, () => [new CameraHelper(sun.shadow.camera)]));
  helpers.add(tools, 'wireframe').onChange((on: boolean) =>
    scene.traverse((child) => {
      const material = (child as Mesh).material as Material | Material[] | undefined;
      for (const one of [material].flat())
        if (one && 'wireframe' in one) (one as Material & { wireframe: boolean }).wireframe = on;
    }),
  );
  helpers
    .add(tools, 'grid')
    .onChange((on: boolean) =>
      helper('grid', on, () => [new GridHelper(20, 20, '#ff5fa2', '#8fa3c7'), new AxesHelper(2)]),
    );
  helpers.add(tools, 'log scene');
  helpers.add(tools, 'log settings');

  return {
    get camera() {
      return free;
    },
    frame() {
      stats.update();
      const { render, memory } = renderer.info;
      frame.calls = render.calls;
      frame.triangles = render.triangles;
      frame.geometries = memory.geometries;
      frame.textures = memory.textures;
      frame.pixelRatio = Number(renderer.getPixelRatio().toFixed(2));
      if (free) {
        free.aspect = stage.camera.aspect;
        free.updateProjectionMatrix();
        orbit?.update();
      }
      for (const helpers of made.values())
        for (const one of helpers) (one as Partial<{ update(): void }>).update?.();
    },
    dispose() {
      flyFree(false);
      for (const name of [...made.keys()]) helper(name, false, () => []);
      gui.destroy();
      stats.dom.remove();
    },
  };
}

/** The scene as an indented list: what is in it, and how heavy each thing is. */
function describe(root: Object3D, depth = 0): string {
  const mesh = root as Mesh;
  const corners = mesh.geometry?.index?.count ?? mesh.geometry?.getAttribute('position')?.count;
  const line = `${'  '.repeat(depth)}${root.type}${root.name ? ` "${root.name}"` : ''}${
    corners ? ` · ${Math.round(corners / 3)} triangles` : ''
  }`;
  return [line, ...root.children.map((child) => describe(child, depth + 1))].join('\n');
}
