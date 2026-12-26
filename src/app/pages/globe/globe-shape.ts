import { Component, computed, input } from '@angular/core';
import { type Continent, type Country, landOf, type Place } from './globe-geo';
import { LAND } from './globe-looks';
import { aimOf, type Outline } from './globe-places';
import { homeOf } from './globe-geo';
import { facing } from './globe-view';

interface Silhouette {
  readonly path: string;
  /** West, north, width and height, with room for the edge. */
  readonly box: string;
}
const CONTINENT = (one: Continent | Country): Continent =>
  one in LAND ? (one as Continent) : homeOf(one as Country);

/** A piece of land as it lies in the middle of the globe, north on top. */
export function silhouette(land: Continent | Country, middle: Place): Silhouette {
  const rings = landOf(land)
    .map((ring) =>
      ring.map(([lon, lat]) => {
        const [x, y, z] = facing({ lat, lon }, middle);
        const long = Math.hypot(x, y) || 1;
        return z > 0 ? ([x, -y] as const) : ([x / long, -y / long] as const);
      }),
    )
    .map((points) => {
      const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
      const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as const;
      return { points, box, size: (box[2] - box[0]) * (box[3] - box[1]) };
    });
  // Specks far out at sea would make everything else tiny.
  const most = Math.max(...rings.map(({ size }) => size));
  const shown = rings.filter(({ size }) => size > most * 0.012);
  const edge = (n: 0 | 1 | 2 | 3) => shown.map(({ box }) => box[n]);
  const [west, north] = [Math.min(...edge(0)), Math.min(...edge(1))];
  const [wide, high] = [Math.max(...edge(2)) - west, Math.max(...edge(3)) - north];
  const k = 100 / Math.max(wide, high);
  const path = shown
    .map(
      ({ points }) =>
        `M${points.map(([x, y]) => `${((x - west) * k).toFixed(1)} ${((y - north) * k).toFixed(1)}`).join('L')}z`,
    )
    .join('');
  return {
    path,
    box: `-4 -4 ${(wide * k + 8).toFixed(1)} ${(high * k + 8).toFixed(1)}`,
  };
}

/** The shape of a piece of land and nothing else, in the colour it has on the globe. */
@Component({
  selector: 'svg[appLand]',
  template: `<svg:path [attr.d]="shape().path" [attr.fill]="color()" />`,
  host: { '[attr.viewBox]': 'shape().box', 'aria-hidden': 'true' },
  styles: `
    path {
      fill-rule: evenodd;
      stroke: #6b4420;
      stroke-width: 2.4;
      stroke-linejoin: round;
      paint-order: stroke;
    }
  `,
})
export class LandArt {
  readonly appLand = input.required<Outline | Country>();
  protected readonly color = computed(() => LAND[CONTINENT(this.appLand())]);
  protected readonly shape = computed(() => {
    const land = this.appLand();
    return silhouette(land, aimOf({ kind: 'shape', land: land as Outline }));
  });
}
