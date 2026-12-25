import { CanvasTexture, LinearMipmapLinearFilter, SRGBColorSpace } from 'three';
import { SHEET_COLUMNS, sheetPlace, SHEET_URL, type ToyId } from '../../shared/toys/toy-list';

const SIZE = 256;
/** The white paper left round a picture that was cut out with scissors. */
const RIM = 9;

/** The picture sheet, once for all worlds. */
let sheet: Promise<HTMLImageElement> | undefined;
export const loadSheet = (): Promise<HTMLImageElement> =>
  (sheet ??= new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => {
      // The next page tries again.
      sheet = undefined;
      reject(new Error('The pictures could not be loaded'));
    };
    image.src = `/${SHEET_URL}`;
  }));

/** One thing, cut out of paper; as a pencil drawing while the book has not its word yet. */
export function cutout(image: HTMLImageElement, toy: ToyId, pencil: boolean): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const paper = canvas.getContext('2d', { willReadFrequently: pencil })!;
  const cell = image.naturalWidth / SHEET_COLUMNS;
  const [column, row] = sheetPlace(toy);
  const draw = (into: CanvasRenderingContext2D, dx: number, dy: number) =>
    into.drawImage(
      image,
      column * cell,
      row * cell,
      cell,
      cell,
      RIM + dx,
      RIM + dy,
      SIZE - 2 * RIM,
      SIZE - 2 * RIM,
    );
  for (let n = 0; n < 20; n++) {
    const a = (n / 20) * Math.PI * 2;
    draw(paper, Math.cos(a) * (RIM - 1), Math.sin(a) * (RIM - 1));
  }
  paper.globalCompositeOperation = 'source-in';
  paper.fillStyle = pencil ? '#fffdf6' : '#ffffff';
  paper.fillRect(0, 0, SIZE, SIZE);
  paper.globalCompositeOperation = 'source-over';
  draw(paper, 0, 0);
  if (pencil) {
    const pixels = paper.getImageData(0, 0, SIZE, SIZE);
    const { data } = pixels;
    for (let at = 0; at < data.length; at += 4) {
      const light = 0.3 * data[at]! + 0.59 * data[at + 1]! + 0.11 * data[at + 2]!;
      const grey = 70 + light * 0.72;
      data[at] = grey;
      data[at + 1] = grey * 0.99;
      data[at + 2] = grey * 0.96;
    }
    paper.putImageData(pixels, 0, 0);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = 4;
  return texture;
}
