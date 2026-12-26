import type { Mesh } from 'three';
import type { Xyz } from '../../shared/archipelago/parts';
import type { SoftParts } from '../../shared/archipelago/soft-parts';

/** Something in a place that moves: the sails, a lantern, the snow. */
export type Mover = (t: number) => void;
export type Build = (parts: SoftParts) => void;

/** What a sprite's home is built with; `DuelScenery` is the builder. */
export interface LandTools {
  /** Everything that keeps its place. */
  still(key: string, build: Build): Mesh;
  /** Parts that shine by themselves. */
  shine(key: string, build: Build): Mesh;
  /** A part that moves on its own round `at`. */
  live(key: string, at: Xyz, build: Build, move: (part: Mesh, t: number) => void): Mesh;
  /** Many small things in the air: one draw for all of them. */
  swarm(color: string, size: number, count: number, place: (index: number, t: number) => Xyz): void;
  /** Clouds that drift slowly from side to side. */
  clouds(color: string, shade: string, spots: readonly Xyz[]): void;
}

/** A steady scatter: the same number for the same index, so a place never jumps about. */
export const scatter = (index: number, salt = 0) => {
  const x = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
