import type { AvatarSpec } from '@feenland/ui';
import type { Island } from './island';
import type { LevelMapLayout } from './level-layout';
import type { MapView } from './map-view';
import type { TrailLayout } from './trail-layout';

/** The world map: one island per place. */
export interface WorldScene {
  readonly kind: 'world';
  readonly key: string;
  readonly ids: readonly string[];
  readonly islands: readonly Island[];
}

/** One game's level map. */
export interface LevelScene {
  readonly kind: 'levels';
  readonly key: string;
  readonly id: string;
  readonly layout: LevelMapLayout;
  /** Best stars per level, in the order of the stones. */
  readonly stars: readonly number[];
}

/** A short trail of islands with a landmark each, like today's adventure. */
export interface TrailScene {
  readonly kind: 'trail';
  readonly key: string;
  readonly ids: readonly string[];
  readonly layout: TrailLayout;
}

/** Everything the 3D map draws. The page decides; the map only shows it. */
export interface MapState {
  readonly scene: WorldScene | LevelScene | TrailScene;
  /** The island or stone the hero stands at. */
  readonly selected: number;
  readonly avatar: AvatarSpec;
  readonly view: MapView;
}
