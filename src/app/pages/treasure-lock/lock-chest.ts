import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  PlaneGeometry,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  TorusGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** The parts of the treasure chest a world animates or recolours. */
export interface ChestModel {
  readonly chest: Group;
  /** Hinged at the back edge: rotate `x` negative to open. */
  readonly lid: Group;
  readonly lidMesh: Mesh;
  readonly crystal: Mesh;
  readonly bodyMaterial: MeshStandardMaterial;
  readonly lidMaterial: MeshStandardMaterial;
  /** The bands, corners and hasp. */
  readonly goldMaterial: MeshStandardMaterial;
  /** The padlock hangs from the hasp: rotate `x`/`z` to swing it. */
  readonly padlock: Group;
  /** The padlock's shackle: lift `position.y` to show it unlocked. */
  readonly shackle: Mesh;
  /** The heap of gold inside, seen once the lid is open. */
  readonly hoard: Mesh;
}

/** Where the padlock hangs, in the chest's space; also where a world aims its glints. */
export const PADLOCK_Y = 0.66;
export const PADLOCK_Z = 0.56;

/** Moves a geometry into place before it is merged with others. */
function placed<G extends BufferGeometry>(
  geometry: G,
  x: number,
  y: number,
  z: number,
  rotateX = 0,
  rotateZ = 0,
): G {
  if (rotateX) geometry.rotateX(rotateX);
  if (rotateZ) geometry.rotateZ(rotateZ);
  geometry.translate(x, y, z);
  return geometry;
}

function merged(parts: BufferGeometry[]): BufferGeometry {
  // Merging needs the same attributes on every part; boxes and cylinders both carry uv.
  const geometry = mergeGeometries(parts.map((part) => part.toNonIndexed()));
  for (const part of parts) part.dispose();
  return geometry;
}

/**
 * Builds the treasure chest from the treasure lock: a planked wooden box with gold bands and
 * corners, a barrel lid that hinges open over a heap of gold, a crystal on top, and a padlock
 * on the front whose face shows `plate`. It depends on Three.js alone, so the loading scene
 * shares it with the game's world. Static parts are merged per material to keep draw calls low.
 */
export function buildChest(plate: Texture, segments = 24): ChestModel {
  const wood = woodTexture();
  const bodyMaterial = new MeshStandardMaterial({ color: '#a8623a', roughness: 0.72, map: wood });
  const lidMaterial = new MeshStandardMaterial({
    color: '#a8623a',
    roughness: 0.72,
    map: wood,
    side: DoubleSide,
  });
  const goldMaterial = new MeshStandardMaterial({
    color: '#f0bf4f',
    metalness: 0.75,
    roughness: 0.32,
    emissive: '#4a2e00',
  });

  const body = new Mesh(new RoundedBoxGeometry(1.5, 0.8, 1, 2, 0.05), bodyMaterial);
  body.position.y = 0.4;
  body.castShadow = true;
  body.receiveShadow = true;

  const bands = new Mesh(
    merged([
      placed(new BoxGeometry(1.55, 0.08, 1.05), 0, 0.05, 0),
      placed(new BoxGeometry(1.55, 0.07, 1.05), 0, 0.77, 0),
      ...[-1, 1].flatMap((side) => [
        placed(new BoxGeometry(0.13, 0.8, 1.05), side * 0.45, 0.4, 0),
        ...[-1, 1].map((back) =>
          placed(new BoxGeometry(0.11, 0.82, 0.11), side * 0.72, 0.41, back * 0.47),
        ),
      ]),
      placed(new BoxGeometry(0.34, 0.2, 0.05), 0, 0.68, 0.51),
    ]),
    goldMaterial,
  );
  bands.castShadow = true;

  // The gold inside: a low dome that glints once the lid is up.
  const hoard = new Mesh(
    new SphereGeometry(0.5, segments, Math.max(6, segments / 3), 0, Math.PI * 2, 0, Math.PI / 2),
    new MeshStandardMaterial({
      color: '#ffd04a',
      metalness: 0.6,
      roughness: 0.35,
      emissive: '#7a4f00',
      emissiveIntensity: 0.8,
    }),
  );
  hoard.scale.set(1.36, 0.42, 0.86);
  hoard.position.y = 0.76;

  const lidMesh = new Mesh(
    new CylinderGeometry(0.5, 0.5, 1.5, segments, 1, false, 0, Math.PI),
    lidMaterial,
  );
  lidMesh.rotation.z = Math.PI / 2;
  lidMesh.position.z = 0.5;
  lidMesh.castShadow = true;
  const lidBands = new Mesh(
    merged([
      ...[-1, 1].map((side) =>
        placed(
          new CylinderGeometry(0.52, 0.52, 0.13, segments, 1, true, 0, Math.PI),
          side * 0.45,
          0,
          0.5,
          0,
          Math.PI / 2,
        ),
      ),
      placed(new BoxGeometry(1.55, 0.06, 0.07), 0, 0.02, 1.0),
      placed(new BoxGeometry(0.16, 0.2, 0.05), 0, -0.06, 1.03),
    ]),
    goldMaterial,
  );
  lidBands.castShadow = true;
  const crystal = new Mesh(
    new OctahedronGeometry(0.18),
    new MeshStandardMaterial({
      color: '#ff9ad5',
      emissive: '#c2187a',
      emissiveIntensity: 0.8,
      transparent: true,
    }),
  );
  crystal.position.set(0, 0.64, 0.5);
  const lid = new Group();
  lid.add(lidMesh, lidBands, crystal);
  lid.position.set(0, 0.8, -0.5);

  // The padlock hangs from the hasp by its shackle; the group's origin is the pivot.
  const lockMetal = new MeshStandardMaterial({
    color: '#d9a03a',
    metalness: 0.7,
    roughness: 0.35,
    emissive: '#3a2200',
  });
  const shackle = new Mesh(new TorusGeometry(0.1, 0.03, 8, 16, Math.PI), lockMetal);
  shackle.position.y = -0.1;
  const lockBody = new Mesh(new RoundedBoxGeometry(0.42, 0.34, 0.14, 2, 0.05), lockMetal);
  lockBody.position.y = -0.27;
  lockBody.castShadow = true;
  const face = new Mesh(
    new PlaneGeometry(0.36, 0.24),
    new MeshBasicMaterial({ map: plate, transparent: true }),
  );
  face.position.set(0, -0.27, 0.072);
  const padlock = new Group();
  padlock.add(shackle, lockBody, face);
  padlock.position.set(0, PADLOCK_Y, PADLOCK_Z);

  const chest = new Group();
  chest.add(body, bands, hoard, lid, padlock);
  return {
    chest,
    lid,
    lidMesh,
    crystal,
    bodyMaterial,
    lidMaterial,
    goldMaterial,
    padlock,
    shackle,
    hoard,
  };
}

/** Light planks with darker seams and grain, tinted by the material colour. */
function woodTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const c = canvas.getContext('2d');
  if (c) {
    c.fillStyle = '#f4e6d6';
    c.fillRect(0, 0, 128, 128);
    for (let plank = 0; plank < 4; plank++) {
      const top = plank * 32;
      c.fillStyle = plank % 2 ? '#ead8c4' : '#f8ece0';
      c.fillRect(0, top + 2, 128, 29);
      c.strokeStyle = 'rgba(90,50,20,0.18)';
      c.lineWidth = 1;
      for (let line = 0; line < 4; line++) {
        const y = top + 7 + line * 6 + ((plank * 3 + line) % 3);
        c.beginPath();
        c.moveTo(0, y);
        c.bezierCurveTo(40, y - 2, 80, y + 2, 128, y);
        c.stroke();
      }
      c.fillStyle = '#6b3f22';
      c.fillRect(0, top, 128, 2);
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}
