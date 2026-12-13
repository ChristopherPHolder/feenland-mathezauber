import type { AvatarSpec } from '@feenland/ui';
import { mixColour } from '@feenland/ui';
import { Color, DataTexture, LinearFilter, RGBAFormat, SRGBColorSpace } from 'three';

/** What a part of the kit is painted as: one column of the palette each. */
export type Role =
  | 'skin'
  | 'hair'
  | 'eye'
  | 'top'
  | 'top2'
  | 'trim'
  | 'bottom'
  | 'shoes'
  | 'cape'
  | 'accent'
  | 'leather'
  | 'leather2'
  | 'metal'
  | 'metal2'
  | 'white'
  | 'dark';

/** A role's colour where the artist shaded it light, and where dark. */
export type Ramp = readonly [light: string, dark: string];

const PAPER = '#fffefb';
const DUSK = '#1a1038';

/** Cloth and leather: lit a little paler, shaded towards a deep violet as in the kit's own art. */
const cloth = (colour: string): Ramp => [
  mixColour(colour, PAPER, 0.2),
  mixColour(colour, DUSK, 0.52),
];

/** The fixed colours: straps, buckles, fur trim. */
const FIXED = {
  accent: ['#ffdc5e', '#c9801c'],
  leather: ['#b9774f', '#6e3524'],
  leather2: ['#a8917d', '#54453d'],
  metal: ['#c6d1d8', '#566067'],
  metal2: ['#737c83', '#343a3f'],
  white: ['#fdfbf6', '#b9c1cc'],
  dark: ['#2c3438', '#060608'],
} as const satisfies Partial<Record<Role, Ramp>>;

/** Every role's colours for this avatar. */
export function roleColours(spec: AvatarSpec): Readonly<Record<Role, Ramp>> {
  return {
    // Skin shades warm, never grey.
    skin: [mixColour(spec.skin, PAPER, 0.1), mixColour(spec.skin, '#8a3a1c', 0.3)],
    hair: [mixColour(spec.hairColour, PAPER, 0.22), mixColour(spec.hairColour, '#140a1e', 0.5)],
    // Dark eyes that still show their colour in the light.
    eye: [mixColour(spec.eyes, '#10101c', 0.25), mixColour(spec.eyes, '#05050a', 0.85)],
    top: cloth(spec.topColour),
    top2: cloth(mixColour(spec.topColour, DUSK, 0.42)),
    trim: [mixColour(spec.topColour, PAPER, 0.82), mixColour(spec.topColour, PAPER, 0.45)],
    bottom: cloth(spec.bottomColour),
    shoes: cloth(spec.shoesColour),
    cape: cloth(spec.capeColour),
    ...FIXED,
  };
}

/** The colour a role mostly shows: for the hand-made extras that go with the kit's parts. */
export function roleColour(ramp: Ramp): string {
  return mixColour(ramp[0], ramp[1], 0.3);
}

/**
 * A palette texture for the kit's parts: a light and a dark texel per role, blended by the
 * part's own shading. Paint it again whenever the avatar changes.
 */
export function createPalette(roles: readonly string[]): DataTexture {
  const texture = new DataTexture(
    new Uint8Array(roles.length * 2 * 4),
    roles.length,
    2,
    RGBAFormat,
  );
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.generateMipmaps = false;
  return texture;
}

const scratch = new Color();

export function paintPalette(texture: DataTexture, roles: readonly string[], spec: AvatarSpec) {
  const colours = roleColours(spec) as Readonly<Record<string, Ramp | undefined>>;
  const data = texture.image.data as Uint8Array;
  for (const [column, role] of roles.entries()) {
    const ramp = colours[role] ?? FIXED.white;
    for (const [row, colour] of ramp.entries()) {
      // The texture is marked sRGB, so the bytes are the hex colour's own.
      scratch.set(colour).convertLinearToSRGB();
      const at = (row * roles.length + column) * 4;
      data[at] = Math.round(scratch.r * 255);
      data[at + 1] = Math.round(scratch.g * 255);
      data[at + 2] = Math.round(scratch.b * 255);
      data[at + 3] = 255;
    }
  }
  texture.needsUpdate = true;
}
