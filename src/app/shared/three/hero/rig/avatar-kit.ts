import {
  type AnimationClip,
  type Bone,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Matrix4,
  type Object3D,
  type SkinnedMesh,
  Vector3,
} from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/** Where the kit is served from, relative to the app. */
export const AVATAR_KIT_URL = 'models/avatar/kit.glb';

/** A part of the kit: its shape and, for each bone, where that bone was when it was modelled. */
export interface KitPart {
  readonly geometry: BufferGeometry;
  readonly inverses: readonly Matrix4[];
}

/** A fresh skeleton: move its bones, bind parts to them. */
export interface KitRig {
  /** Holds the bones; the animation mixer's root. */
  readonly root: Group;
  /** In the kit's bone order, which is the order of every part's `inverses`. */
  readonly bones: Bone[];
  readonly bone: (name: BoneName) => Bone;
}

export type BoneName =
  | 'root'
  | 'hips'
  | 'spine'
  | 'chest'
  | 'head'
  | 'upperarm_l'
  | 'lowerarm_l'
  | 'wrist_l'
  | 'hand_l'
  | 'handslot_l'
  | 'upperarm_r'
  | 'lowerarm_r'
  | 'wrist_r'
  | 'hand_r'
  | 'handslot_r'
  | 'upperleg_l'
  | 'lowerleg_l'
  | 'foot_l'
  | 'toes_l'
  | 'upperleg_r'
  | 'lowerleg_r'
  | 'foot_r'
  | 'toes_r';

/**
 * The avatar kit (`public/models/avatar/kit.glb`, built by `scripts/avatar-kit/build.mjs`):
 * rigged heads, hair, bodies, arms, legs and hats that all fit one skeleton, and the clips that
 * move it. Parts are painted through a palette: each corner's `uv.x` names a role (skin, hair,
 * top …) and `uv.y` how light or dark the artist shaded it, so one small texture per avatar
 * colours everything.
 */
export class AvatarKit {
  readonly parts: ReadonlyMap<string, KitPart>;
  readonly clips: ReadonlyMap<string, AnimationClip>;
  /** The palette's columns, in order. */
  readonly roles: readonly string[];
  readonly boneNames: readonly string[];
  private readonly skeletonRoot: Object3D;
  private readonly restWorld: readonly Matrix4[];
  private readonly rigid = new Map<string, BufferGeometry>();

  constructor(scene: Object3D, clips: readonly AnimationClip[]) {
    const parts = new Map<string, KitPart>();
    let bones: Bone[] | undefined;
    scene.updateMatrixWorld(true);
    scene.traverse((object) => {
      const mesh = object as SkinnedMesh;
      if (!mesh.isSkinnedMesh) return;
      bones ??= mesh.skeleton.bones;
      parts.set(mesh.name, { geometry: mesh.geometry, inverses: mesh.skeleton.boneInverses });
    });
    if (!bones?.length) throw new Error('The avatar kit has no skeleton');
    this.parts = parts;
    this.clips = new Map(clips.map((clip) => [clip.name, clip]));
    this.roles = (scene.userData['roles'] as string[] | undefined) ?? [];
    this.boneNames = bones.map((bone) => bone.name);
    this.skeletonRoot = bones.find((bone) => bone.name === 'root') ?? bones[0]!;
    const rig = this.skeletonRoot.parent;
    const toRig = rig ? rig.matrixWorld.clone().invert() : new Matrix4();
    this.restWorld = bones.map((bone) => toRig.clone().multiply(bone.matrixWorld));
  }

  /** Where a bone rests, in the kit's own units (the figure stands about 2.2 tall). */
  restPosition(name: BoneName): Vector3 {
    return new Vector3().setFromMatrixPosition(this.restWorld[this.boneNames.indexOf(name)]!);
  }

  /**
   * Takes a point in the kit's units into a bone's own space: a group with this matrix, added
   * to the bone, lets its children be placed as if the figure stood at rest.
   */
  restInverse(name: BoneName): Matrix4 {
    return this.restWorld[this.boneNames.indexOf(name)]!.clone().invert();
  }

  /** A new skeleton in its rest pose. */
  rig(): KitRig {
    const root = new Group();
    root.add(this.skeletonRoot.clone(true));
    const byName = new Map<string, Bone>();
    root.traverse((object) => {
      if ((object as Bone).isBone) byName.set(object.name, object as Bone);
    });
    const bones = this.boneNames.map((name) => byName.get(name)!);
    return { root, bones, bone: (name) => byName.get(name)! };
  }

  /**
   * A part as a plain shape in the kit's units, standing where it stands at rest: for parts
   * that ride on one bone without bending (everything on the head) and for measuring.
   */
  solid(name: string): BufferGeometry {
    const known = this.rigid.get(name);
    if (known) return known;
    const part = this.parts.get(name);
    if (!part) throw new Error(`No avatar part ${name}`);
    const source = part.geometry;
    const position = source.getAttribute('position');
    const normal = source.getAttribute('normal');
    const index = source.getAttribute('skinIndex');
    const weight = source.getAttribute('skinWeight');
    const places = part.inverses.map((inverse, at) =>
      this.restWorld[at]!.clone().multiply(inverse),
    );
    const positions = new Float32Array(position.count * 3);
    const normals = new Float32Array(position.count * 3);
    const point = new Vector3();
    const moved = new Vector3();
    const sum = new Vector3();
    for (let v = 0; v < position.count; v++) {
      for (const [attribute, into, direction] of [
        [position, positions, false],
        [normal, normals, true],
      ] as const) {
        point.fromBufferAttribute(attribute, v);
        sum.set(0, 0, 0);
        for (let slot = 0; slot < 4; slot++) {
          const share = weight.getComponent(v, slot);
          if (!share) continue;
          const place = places[index.getComponent(v, slot)]!;
          moved.copy(point);
          if (direction) moved.transformDirection(place);
          else moved.applyMatrix4(place);
          sum.addScaledVector(moved, share);
        }
        if (direction) sum.normalize();
        sum.toArray(into, v * 3);
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
    const uv = source.getAttribute('uv');
    const uvs = new Float32Array(uv.count * 2);
    for (let v = 0; v < uv.count; v++) {
      uvs[v * 2] = uv.getX(v);
      uvs[v * 2 + 1] = uv.getY(v);
    }
    geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
    geometry.setIndex(source.getIndex());
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    this.rigid.set(name, geometry);
    return geometry;
  }
}

/** Reads a kit from the bytes of its file. */
export async function parseAvatarKit(bytes: ArrayBuffer): Promise<AvatarKit> {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.parseAsync(bytes, '');
  return new AvatarKit(gltf.scene, gltf.animations);
}

let loading: Promise<AvatarKit> | undefined;
let loaded: AvatarKit | null = null;

/** The kit once it has been fetched, or null: for code that cannot wait. */
export function loadedAvatarKit(): AvatarKit | null {
  return loaded;
}

/** Hands over a kit that was read some other way (tests read it from disk). */
export function provideAvatarKit(kit: AvatarKit) {
  loaded = kit;
  loading = Promise.resolve(kit);
}

/**
 * Fetches the kit, once: every avatar on the page is built from the same shapes and clips. A
 * failed fetch is forgotten, so the next avatar tries again.
 */
export function avatarKit(base: string = globalThis.document?.baseURI ?? '/'): Promise<AvatarKit> {
  loading ??= fetch(new URL(AVATAR_KIT_URL, base))
    .then((response) => {
      if (!response.ok) throw new Error(`Avatar kit: ${response.status}`);
      return response.arrayBuffer();
    })
    .then(parseAvatarKit)
    .then(
      (kit) => (loaded = kit),
      (error: unknown) => {
        loading = undefined;
        throw error;
      },
    );
  return loading;
}

/** How long to wait before asking for the kit again, and the longest such wait. */
const RETRY_MS = 2000;
const RETRY_MS_MOST = 30_000;

/**
 * Hands the kit to `use`: at once when it is here, else when it arrives. A fetch that fails is
 * tried again (after 2, 4, 8 … at most 30 seconds) for as long as `wanted()` holds, so a
 * connection that drops for a moment does not leave a world without its avatar.
 */
export function whenAvatarKit(
  use: (kit: AvatarKit) => void,
  wanted: () => boolean = () => true,
  wait = RETRY_MS,
) {
  if (loaded) {
    use(loaded);
    return;
  }
  avatarKit().then(
    (kit) => {
      if (wanted()) use(kit);
    },
    () => {
      if (wanted())
        setTimeout(() => {
          if (wanted()) whenAvatarKit(use, wanted, Math.min(wait * 2, RETRY_MS_MOST));
        }, wait);
    },
  );
}
