/** The toy animals several games share: the picnic's guests, the friends who cross the bridge. */
export const ANIMALS = [
  'hedgehog',
  'bunny',
  'frog',
  'mouse',
  'fox',
  'duck',
  'bear',
  'owl',
  'squirrel',
  'lamb',
  'cat',
  'badger',
  'raccoon',
  'panda',
  'koala',
  'pig',
  'otter',
  'lion',
  'cow',
  'penguin',
  'hamster',
] as const;

export type AnimalKind = (typeof ANIMALS)[number];

export type Ears = 'round' | 'long' | 'pointy' | 'floppy' | 'tiny' | 'none' | 'tufts';
export type Snout = 'nose' | 'beak' | 'wide' | 'button' | 'disc';

export interface AnimalLook {
  readonly fur: string;
  readonly light: string;
  readonly dark: string;
  readonly ears: Ears;
  readonly snout: Snout;
}

export const ANIMAL_LOOKS: Record<AnimalKind, AnimalLook> = {
  hedgehog: { fur: '#c9a57e', light: '#f1dcc0', dark: '#5b4031', ears: 'tiny', snout: 'nose' },
  bunny: { fur: '#ece4dc', light: '#fffaf6', dark: '#e8a3b4', ears: 'long', snout: 'button' },
  frog: { fur: '#6cbf4f', light: '#d8f0a8', dark: '#2f6b2a', ears: 'none', snout: 'wide' },
  mouse: { fur: '#b9b2ad', light: '#f2e6e2', dark: '#e79aa8', ears: 'round', snout: 'button' },
  fox: { fur: '#e5793b', light: '#fff4e6', dark: '#3a2418', ears: 'pointy', snout: 'nose' },
  duck: { fur: '#ffe066', light: '#fff6c4', dark: '#f39a2b', ears: 'none', snout: 'beak' },
  bear: { fur: '#a8703f', light: '#e3c39a', dark: '#6b4224', ears: 'round', snout: 'nose' },
  owl: { fur: '#9b7653', light: '#efdcc0', dark: '#f0a830', ears: 'tufts', snout: 'beak' },
  squirrel: { fur: '#c0622d', light: '#f4dcc0', dark: '#7a3a17', ears: 'pointy', snout: 'button' },
  lamb: { fur: '#fbf8f1', light: '#f3e6d8', dark: '#4a3a33', ears: 'long', snout: 'button' },
  cat: { fur: '#8b8f9c', light: '#eef0f4', dark: '#3c3f4a', ears: 'pointy', snout: 'button' },
  badger: { fur: '#6f6a66', light: '#f4f1ec', dark: '#2a2624', ears: 'tiny', snout: 'nose' },
  raccoon: { fur: '#a3a8b0', light: '#f2f4f6', dark: '#33363d', ears: 'round', snout: 'nose' },
  panda: { fur: '#fbfaf6', light: '#ffffff', dark: '#2d2b30', ears: 'round', snout: 'button' },
  koala: { fur: '#a7b3c4', light: '#eef2f6', dark: '#f0b3c0', ears: 'round', snout: 'nose' },
  pig: { fur: '#f8b9c5', light: '#fbd3da', dark: '#d9778d', ears: 'floppy', snout: 'disc' },
  otter: { fur: '#8f5f3b', light: '#efdcbf', dark: '#472d1c', ears: 'tiny', snout: 'nose' },
  lion: { fur: '#f2b950', light: '#fff0cf', dark: '#b4622a', ears: 'round', snout: 'nose' },
  cow: { fur: '#fbf7f0', light: '#f6d9cf', dark: '#6b4a3a', ears: 'floppy', snout: 'disc' },
  penguin: { fur: '#3d4760', light: '#ffffff', dark: '#f39a2b', ears: 'none', snout: 'beak' },
  hamster: { fur: '#eda15a', light: '#fff7ea', dark: '#d98a86', ears: 'round', snout: 'button' },
};
