import { encode } from 'uqr';

/** A QR code as one SVG path of unit squares, `size` modules wide (quiet zone not included). */
export interface QrDrawing {
  readonly size: number;
  readonly path: string;
}

export function qrDrawing(text: string): QrDrawing {
  const { size, data } = encode(text, { ecc: 'M', border: 0 });
  let path = '';
  data.forEach((row, y) => {
    // Runs of dark modules become one rectangle each, which keeps the path short.
    let x = 0;
    while (x < size) {
      if (!row[x]) {
        x++;
        continue;
      }
      const start = x;
      while (x < size && row[x]) x++;
      path += `M${start} ${y}h${x - start}v1h${start - x}z`;
    }
  });
  return { size, path };
}
