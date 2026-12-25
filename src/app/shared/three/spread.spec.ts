import { PerspectiveCamera, Vector3, WebGLRenderer } from 'three';
import { pixelsPerUnit } from './particles';
import { drawSpread, NO_SPREAD } from './spread';

const BOX = { width: 600, height: 400 };
const AROUND = { top: 100, right: 300, bottom: 60, left: 20 };

function looking() {
  const camera = new PerspectiveCamera(40, BOX.width / BOX.height, 0.1, 100);
  camera.position.set(2, 3, 12);
  camera.lookAt(0, 1, 0);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  return camera;
}
/** Where a point lands, in pixels from the top left of a canvas of this size. */
function pixel(camera: PerspectiveCamera, point: Vector3, width: number, height: number) {
  const { x, y } = point.clone().project(camera);
  return [((x + 1) / 2) * width, ((1 - y) / 2) * height] as const;
}

describe('drawSpread', () => {
  const point = new Vector3(1.4, 2.2, -1);
  const drawn = (camera: PerspectiveCamera) => {
    const before = pixel(camera, point, BOX.width, BOX.height);
    let inCanvas: readonly [number, number] = [0, 0];
    drawSpread(camera, BOX.width, BOX.height, AROUND, () => {
      inCanvas = pixel(
        camera,
        point,
        BOX.width + AROUND.left + AROUND.right,
        BOX.height + AROUND.top + AROUND.bottom,
      );
    });
    expect(inCanvas[0]).toBeCloseTo(before[0] + AROUND.left, 3);
    expect(inCanvas[1]).toBeCloseTo(before[1] + AROUND.top, 3);
  };

  it('keeps what the box frames in its place on the page', () => {
    drawn(looking());
  });

  it('does so for a camera that already looks off centre', () => {
    const camera = looking();
    camera.setViewOffset(600, 500, 0, 60, 600, 400);
    drawn(camera);
    expect(camera.view).toMatchObject({ enabled: true, fullHeight: 500, offsetY: 60, height: 400 });
  });

  it('gives the camera back as it was', () => {
    const camera = looking();
    const before = camera.projectionMatrix.clone();
    drawSpread(camera, BOX.width, BOX.height, AROUND, () => {
      expect(camera.projectionMatrix.equals(before)).toBe(false);
    });
    expect(camera.projectionMatrix.equals(before)).toBe(true);
    expect(camera.aspect).toBe(1.5);
  });

  it('keeps points the size they have in the box alone', () => {
    const camera = looking();
    const canvas = (height: number) => ({ domElement: { height } }) as unknown as WebGLRenderer;
    const alone = pixelsPerUnit(canvas(BOX.height), camera);
    drawSpread(camera, BOX.width, BOX.height, AROUND, () => {
      const tall = canvas(BOX.height + AROUND.top + AROUND.bottom);
      expect(pixelsPerUnit(tall, camera)).toBeCloseTo(alone, 3);
    });
  });

  it('leaves the camera alone when the canvas is the box', () => {
    const camera = looking();
    const before = camera.projectionMatrix.clone();
    drawSpread(camera, BOX.width, BOX.height, NO_SPREAD, () => {
      expect(camera.projectionMatrix.equals(before)).toBe(true);
    });
  });
});
