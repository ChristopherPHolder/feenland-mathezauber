/**
 * Which recordings the game music is played with. All of them are in the public domain (CC0):
 *
 * - VSCO 2 Community Edition and the Versilian Community Sample Library, by Versilian Studios
 * - FreePats sound banks
 *
 * `build.ts` fetches them, trims, tunes and levels them and packs one small file per instrument.
 */
export type Library = 'VSCO' | 'VCSL' | `freepats/${string}`;

export interface Source {
  readonly from: Library;
  /** The folder in the library. */
  readonly dir: string;
  /** Matches the file names to use; group 1 is the note (`A#3`), missing for drums. */
  readonly files: RegExp;
  /** Semitones between the note in the file name and the sounding note (C4 = 60). */
  readonly shift?: number;
  /** Only notes in this range (sounding, midi). */
  readonly range?: readonly [number, number];
}

export interface InstrumentSpec {
  /** `ring`: struck or plucked, fades by itself. `hold`: lasts as long as the note. `drum`: no pitch. */
  readonly kind: 'ring' | 'hold' | 'drum';
  /** Seconds kept of each recording. */
  readonly seconds: number;
  /** Seconds a note takes to fade once it is let go. */
  readonly release: number;
  /** A struck instrument nobody mutes: every note rings to its end. */
  readonly rings?: boolean;
  /** The same player's short notes, used for quick ones. */
  readonly short?: string;
  readonly sources: readonly Source[];
  /** Skips recordings closer than this many semitones to the last one kept. */
  readonly every?: number;
  /** Bars, bells and thumb pianos: take the pitch from the strongest tone, not the file name. */
  readonly free?: boolean;
  /** An ffmpeg filter, to take the edge off a bright recording. */
  readonly tone?: string;
  /** Loudness, 1 for most. */
  readonly level?: number;
}

const N = String.raw`([A-G]#?-?\d)`;
const re = (source: string) => new RegExp(`^${source.replace('@', N)}$`);

export const CATALOGUE: Readonly<Record<string, InstrumentSpec>> = {
  // Plucked and struck
  harp: {
    kind: 'ring',
    seconds: 3.2,
    release: 0.7,
    every: 4,
    sources: [
      {
        from: 'VCSL',
        dir: 'Chordophones/Composite Chordophones/Concert Harp',
        files: re('KSHarp_@_mf\\d'),
        range: [36, 88],
      },
    ],
  },
  guitar: {
    kind: 'ring',
    seconds: 2.4,
    release: 0.25,
    every: 4,
    sources: [
      {
        from: 'freepats/spanish-classical-guitar',
        dir: 'samples',
        files: re('@'),
        range: [40, 81],
      },
    ],
  },
  ukulele: {
    kind: 'ring',
    seconds: 1.8,
    release: 0.2,
    every: 3,
    sources: [{ from: 'freepats/ukulele1', dir: 'samples', files: re('@'), range: [58, 84] }],
  },
  piano: {
    kind: 'ring',
    seconds: 3,
    release: 0.22,
    every: 4,
    tone: 'lowpass=f=6500:p=1',
    sources: [
      {
        from: 'VCSL',
        dir: 'Chordophones/Zithers/Grand Piano, Steinway B/NoSus',
        files: re('JHPiano_NoSus_Close_@_vl2_rr1'),
        range: [33, 88],
      },
    ],
  },
  harpsichord: {
    kind: 'ring',
    seconds: 2,
    release: 0.12,
    every: 4,
    tone: 'lowpass=f=6000:p=1',
    sources: [
      {
        from: 'VCSL',
        dir: 'Chordophones/Zithers/Harpsichord, Italian/Sustains/stop1',
        files: re('Harpsichord_stop1_@_1'),
        shift: 12,
        range: [40, 84],
      },
    ],
  },
  marimba: {
    kind: 'ring',
    rings: true,
    free: true,
    seconds: 1.5,
    release: 0.3,
    sources: [
      {
        from: 'VCSL',
        dir: 'Idiophones/Struck Idiophones/Marimba',
        files: re('Marimba_hit_Outrigger_@_med_01'),
        range: [36, 91],
      },
    ],
  },
  vibes: {
    kind: 'ring',
    rings: true,
    free: true,
    seconds: 3,
    release: 0.35,
    every: 4,
    sources: [
      {
        from: 'VCSL',
        dir: 'Idiophones/Struck Idiophones/Vibraphone/Soft Mallets',
        files: re('Vibes_soft_@_v1_rr\\d_Main'),
      },
    ],
  },
  xylophone: {
    kind: 'ring',
    rings: true,
    free: true,
    seconds: 0.9,
    release: 0.2,
    tone: 'lowpass=f=5000:p=1',
    sources: [
      {
        from: 'VCSL',
        dir: 'Idiophones/Struck Idiophones/Xylophone/Soft Mallets',
        files: re('Xylo_Soft_@_pp_01_far'),
      },
    ],
  },
  glockenspiel: {
    kind: 'ring',
    rings: true,
    free: true,
    seconds: 1.8,
    release: 0.4,
    tone: 'lowpass=f=4200:p=1',
    sources: [
      {
        from: 'VCSL',
        dir: 'Idiophones/Struck Idiophones/Glockenspiel',
        files: re('glock_soft_@_\\d+'),
      },
    ],
  },
  handchimes: {
    kind: 'ring',
    rings: true,
    free: true,
    seconds: 2.6,
    release: 0.4,
    every: 4,
    sources: [
      {
        from: 'VCSL',
        dir: 'Idiophones/Struck Idiophones/Hand Chimes',
        files: re('sus_@_r01_main'),
      },
    ],
  },
  thumbpiano: {
    kind: 'ring',
    rings: true,
    free: true,
    seconds: 1.6,
    release: 0.35,
    every: 3,
    sources: [
      {
        from: 'VCSL',
        dir: 'Idiophones/Plucked Idiophones/Kalimba, Tanzania',
        files: re('MBira3_pluck_Main_@_k(?!25)\\d+(?:alt)?_50_100_rr2'),
      },
    ],
  },
  balafon: {
    kind: 'ring',
    rings: true,
    free: true,
    seconds: 0.9,
    release: 0.2,
    sources: [
      {
        from: 'VCSL',
        dir: 'Idiophones/Struck Idiophones/Balafon/Soft Mallet',
        files: re('EthnicXylo_softM_@_vl2_rr\\d_Mid'),
      },
    ],
  },
  hang: {
    kind: 'ring',
    rings: true,
    seconds: 2.4,
    release: 0.4,
    sources: [{ from: 'freepats/hang-D-minor', dir: 'samples', files: /^([A-G]b?\d)_02$/ }],
  },
  bass: {
    kind: 'ring',
    seconds: 1.7,
    release: 0.12,
    every: 3,
    sources: [
      {
        from: 'VSCO',
        dir: 'Strings/Solo Contrabass/Pizz',
        files: re('BKCtbss_Pizz_@_v1_rr1'),
        shift: 12,
      },
    ],
  },
  pizzicato: {
    kind: 'ring',
    seconds: 0.9,
    release: 0.2,
    every: 4,
    sources: [
      {
        from: 'VSCO',
        dir: 'Strings/Cello Section/pizzT',
        files: re('pizzT_@_v1_RR1'),
        shift: 12,
        range: [36, 54],
      },
      {
        from: 'VSCO',
        dir: 'Strings/Viola Section/pizz',
        files: re('ViolaEns_pizz_@_v1_rr1'),
        shift: 12,
        range: [55, 66],
      },
      {
        from: 'VSCO',
        dir: 'Strings/Violin Section/Pizz',
        files: re('VlnEns_Pizz_@_v1_rr1'),
        shift: 12,
        range: [67, 90],
      },
    ],
  },
  spiccato: {
    kind: 'ring',
    seconds: 0.6,
    release: 0.15,
    every: 4,
    tone: 'lowpass=f=6500:p=1',
    sources: [
      {
        from: 'VSCO',
        dir: 'Strings/Cello Section/spic',
        files: re('spic_@_v1_RR1'),
        shift: 12,
        range: [36, 54],
      },
      {
        from: 'VSCO',
        dir: 'Strings/Viola Section/spic',
        files: re('Violas_spic_@_v1_rr1'),
        shift: 12,
        range: [55, 66],
      },
      {
        from: 'VSCO',
        dir: 'Strings/Violin Section/Spic',
        files: re('VlnEns_Spic_@_v1_rr1'),
        shift: 12,
        range: [67, 90],
      },
    ],
  },
  // Bowed, blown and sung
  strings: {
    kind: 'hold',
    seconds: 4.6,
    release: 0.55,
    every: 4,
    tone: 'lowpass=f=5500:p=1',
    sources: [
      {
        from: 'VSCO',
        dir: 'Strings/Cello Section/susvib',
        files: re('susvib_@_v1_1'),
        shift: 12,
        range: [36, 54],
      },
      {
        from: 'VSCO',
        dir: 'Strings/Viola Section/susvib',
        files: re('ViolaEns_susvib_@_v1_1'),
        shift: 12,
        range: [55, 66],
      },
      {
        from: 'VSCO',
        dir: 'Strings/Violin Section/susVib',
        files: re('VlnEns_susVib_@_v1'),
        shift: 12,
        range: [67, 90],
      },
    ],
  },
  violin: {
    kind: 'hold',
    seconds: 2.8,
    release: 0.16,
    every: 3,
    tone: 'lowpass=f=5200:p=1',
    sources: [
      {
        from: 'VSCO',
        dir: 'Strings/Solo Violin/Arco Vib',
        files: re('LLVln_ArcoVib_@_p'),
        range: [55, 86],
      },
    ],
  },
  flute: {
    kind: 'hold',
    short: 'flutestac',
    seconds: 3,
    release: 0.14,
    every: 4,
    tone: 'lowpass=f=5500:p=1',
    sources: [
      {
        from: 'VSCO',
        dir: 'Woodwinds/Flute/susvib',
        files: re('LDFlute_susvib_@_v1_1'),
        shift: 12,
        range: [58, 90],
      },
    ],
  },
  recorder: {
    kind: 'hold',
    seconds: 2.6,
    release: 0.12,
    every: 3,
    sources: [
      {
        from: 'VCSL',
        dir: 'Aerophones/Edge-blown Aerophones/Baroque Tenor Recorder/SusVib',
        files: re('TenRecorder_SusVib_@_rr1_Main'),
        shift: 12,
      },
    ],
  },
  ocarina: {
    kind: 'hold',
    seconds: 2.6,
    release: 0.12,
    every: 3,
    sources: [
      {
        from: 'VCSL',
        dir: 'Aerophones/Edge-blown Aerophones/Ocarina, Typical/Sustains/SusVib',
        files: re('StdOcarina_SusVib_@'),
        shift: 12,
      },
    ],
  },
  oboe: {
    kind: 'hold',
    short: 'oboestac',
    seconds: 2.8,
    release: 0.14,
    every: 4,
    tone: 'lowpass=f=5000:p=1',
    sources: [
      {
        from: 'VSCO',
        dir: 'Woodwinds/Oboe/Vib',
        files: re('Oboe_Vib_@_v1_Main'),
        shift: 12,
      },
    ],
  },
  clarinet: {
    kind: 'hold',
    short: 'clarinetstac',
    seconds: 2.8,
    release: 0.12,
    every: 4,
    tone: 'lowpass=f=5500:p=1',
    sources: [
      {
        from: 'VSCO',
        dir: 'Woodwinds/Clarinet/susLong',
        files: re('DCClar_susLong_@_v1_rr1_sum'),
        shift: 12,
      },
    ],
  },
  bassoon: {
    kind: 'hold',
    short: 'bassoonstac',
    seconds: 2.4,
    release: 0.12,
    every: 4,
    sources: [
      {
        from: 'VSCO',
        dir: 'Woodwinds/Bassoon/vib',
        files: re('PSBassoon_@_v2_1'),
        shift: 12,
      },
    ],
  },
  sax: {
    kind: 'hold',
    seconds: 2.6,
    release: 0.14,
    every: 4,
    tone: 'lowpass=f=4500:p=1',
    sources: [
      {
        from: 'VCSL',
        dir: 'Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato',
        files: re('BrettTenor_Vib_Main_@_var\\d'),
        shift: 12,
      },
    ],
  },
  harmonica: {
    kind: 'hold',
    seconds: 2.4,
    release: 0.12,
    every: 4,
    tone: 'lowpass=f=4500:p=1',
    sources: [
      {
        from: 'VCSL',
        dir: 'Aerophones/Free Aerophones/Harmonica-Hohner-Super64/Sustains/Vib',
        files: re('Hohner-Super64_Vib_@'),
        shift: 12,
        range: [48, 80],
      },
    ],
  },
  accordion: {
    kind: 'hold',
    seconds: 2.6,
    release: 0.12,
    every: 3,
    tone: 'lowpass=f=4200:p=1',
    sources: [
      {
        from: 'freepats/button-accordion-HN',
        dir: '',
        files: re('Button Accordion HN @'),
        range: [58, 84],
      },
    ],
  },
  horn: {
    kind: 'hold',
    short: 'hornstac',
    seconds: 3,
    release: 0.2,
    every: 3,
    sources: [
      {
        from: 'VSCO',
        dir: 'Brass/F Horn/sus',
        files: /^MOHorn_sus_([A-G]#?[12](?=_v2)|C3(?=_v2)|[DF]4(?=_v1))_v[12]_1$/,
        shift: 12,
      },
    ],
  },
  trumpet: {
    kind: 'hold',
    short: 'trumpetstac',
    seconds: 2.4,
    release: 0.14,
    every: 4,
    tone: 'lowpass=f=4500:p=1',
    sources: [
      {
        from: 'VSCO',
        dir: 'Brass/Trumpet/susvib',
        files: re('Sum_SHTrumpet_susvib_@_v1_rr1'),
        shift: 12,
      },
    ],
  },
  trombone: {
    kind: 'hold',
    seconds: 2.4,
    release: 0.16,
    every: 4,
    tone: 'lowpass=f=4000:p=1',
    sources: [
      {
        from: 'VSCO',
        dir: 'Brass/Tenor Trombone/sus',
        files: re('tenortbn_sus_@_v1_1'),
        shift: 12,
      },
    ],
  },
  tuba: {
    kind: 'hold',
    short: 'tubastac',
    seconds: 2.2,
    release: 0.14,
    sources: [
      {
        from: 'VSCO',
        dir: 'Brass/Tuba/sus',
        files: re('Tuba3_sus_@_v1_rr1_Mid'),
        shift: 12,
      },
    ],
  },
  choir: {
    kind: 'hold',
    seconds: 4.5,
    release: 0.7,
    tone: 'lowpass=f=3500:p=1',
    sources: [
      {
        from: 'freepats/synth-pad-choir',
        dir: 'samples',
        files: re('@'),
        range: [45, 85],
      },
    ],
  },
  wineglass: {
    kind: 'hold',
    free: true,
    seconds: 4.5,
    release: 0.8,
    sources: [
      {
        from: 'VCSL',
        dir: 'Idiophones/Friction Idiophones/Wine Glasses/Sustains/Slow',
        files: re('glass\\d_@_Slow_\\d_Main'),
      },
    ],
  },
  organ: {
    kind: 'hold',
    seconds: 3.2,
    release: 0.2,
    every: 4,
    tone: 'lowpass=f=4500:p=1',
    sources: [
      {
        from: 'VCSL',
        dir: "Aerophones/Edge-blown Aerophones/Renaissance Organ/8'",
        files: re('RenOrgan_8foot_Room_@_rr1'),
        shift: 12,
        range: [45, 84],
      },
    ],
  },
  // Short notes of the same players, for bouncy tunes
  flutestac: {
    kind: 'ring',
    seconds: 0.5,
    release: 0.1,
    tone: 'lowpass=f=5500:p=1',
    sources: [
      {
        from: 'VSCO',
        dir: 'Woodwinds/Flute/stac',
        files: re('LDFlute_stac_@_v1_rr1'),
        shift: 12,
        range: [58, 90],
      },
    ],
  },
  clarinetstac: {
    kind: 'ring',
    seconds: 0.5,
    release: 0.1,
    every: 4,
    tone: 'lowpass=f=5500:p=1',
    sources: [
      {
        from: 'VSCO',
        dir: 'Woodwinds/Clarinet/stac',
        files: re('DCClar_stac_@_v2_rr1_sum'),
        shift: 12,
      },
    ],
  },
  oboestac: {
    kind: 'ring',
    seconds: 0.5,
    release: 0.1,
    tone: 'lowpass=f=5000:p=1',
    sources: [
      {
        from: 'VSCO',
        dir: 'Woodwinds/Oboe/Stacc',
        files: re('Oboe_Stacc_@_v1_rr1_Main'),
        shift: 12,
      },
    ],
  },
  bassoonstac: {
    kind: 'ring',
    seconds: 0.5,
    release: 0.1,
    every: 4,
    sources: [
      {
        from: 'VSCO',
        dir: 'Woodwinds/Bassoon/stac',
        files: re('PSBassoon_@_v2_rr1'),
        shift: 12,
      },
    ],
  },
  hornstac: {
    kind: 'ring',
    seconds: 0.6,
    release: 0.12,
    every: 4,
    sources: [
      {
        from: 'VSCO',
        dir: 'Brass/F Horn/stac',
        files: re('MOHorn_stac_@_v1_rr1'),
        shift: 12,
      },
    ],
  },
  trumpetstac: {
    kind: 'ring',
    seconds: 0.5,
    release: 0.1,
    every: 4,
    tone: 'lowpass=f=4500:p=1',
    sources: [
      {
        from: 'VSCO',
        dir: 'Brass/Trumpet/stac',
        files: re('Sum_SHTrumpet_stac_@_v1_rr1'),
        shift: 12,
      },
    ],
  },
  tubastac: {
    kind: 'ring',
    seconds: 0.6,
    release: 0.12,
    sources: [
      {
        from: 'VSCO',
        dir: 'Brass/Tuba/stac',
        files: re('Tuba3_stac_@_v1_rr1_Sum'),
        shift: 12,
      },
    ],
  },
};

const VCSL_DRUM = 'Membranophones/Struck Membranophones';
const VCSL_WOOD = 'Idiophones/Struck Idiophones';
const WORLD = 'freepats/world-percussion' as const;
const drum = (
  seconds: number,
  from: Library,
  dir: string,
  files: string,
  extra: Partial<InstrumentSpec> = {},
): InstrumentSpec => ({
  kind: 'drum',
  seconds,
  release: 0.1,
  sources: [{ from, dir, files: new RegExp(`^${files}$`) }],
  ...extra,
});

/** Drums: every recording is another hit of the same drum, so repeats never sound copied. */
export const DRUMS: Readonly<Record<string, InstrumentSpec>> = {
  bassdrum: drum(0.9, 'VCSL', `${VCSL_DRUM}/Bass Drum 1`, 'BDrumNew_hit_v[23]_rr\\d_Sum'),
  cajonlow: drum(0.45, 'VCSL', `${VCSL_WOOD}/Cajon`, 'Cajon_hit1_mp_rr\\d'),
  cajonhigh: drum(0.35, 'VCSL', `${VCSL_WOOD}/Cajon`, 'Cajon_hit3_(?:mp|p)_rr\\d'),
  framedrum: drum(0.9, 'VCSL', `${VCSL_DRUM}/Frame Drum`, 'HDrumL_Hit_v2_rr\\d_Sum'),
  framesmall: drum(0.6, 'VCSL', `${VCSL_DRUM}/Frame Drum`, 'HDrumS_Hit_v2_rr\\d_Sum'),
  snaredrum: drum(0.4, 'VCSL', `${VCSL_DRUM}/Snare Drum, Modern 1`, 'Snare2_HitSN_v3_rr\\d_Mid', {
    tone: 'lowpass=f=7000:p=1',
  }),
  marchsnare: drum(
    0.4,
    'VCSL',
    `${VCSL_DRUM}/Snare Drum, Rope Tension/Low`,
    'RopeSnare_low_sn_Main_vl[12]_rr\\d',
    { tone: 'lowpass=f=7000:p=1' },
  ),
  sidestick: drum(0.25, 'VCSL', `${VCSL_DRUM}/Snare Drum, Modern 2`, 'Snare3M_Xstick_v2_rr\\d_Mid'),
  hihat: drum(0.18, 'VCSL', `${VCSL_WOOD}/Hi-Hat Cymbal`, 'HiHat_HitC_v[12]_rr\\d_Mid', {
    tone: 'lowpass=f=9000:p=1',
  }),
  eggshaker: drum(0.2, WORLD, 'samples/EggShaker', 'soft_0[1-4]'),
  maracas: drum(0.25, WORLD, 'samples/Maracas', '02_0[1-4]'),
  jingles: drum(0.4, WORLD, 'samples/Tambourine', '0[1-4]_01', { tone: 'lowpass=f=8500:p=1' }),
  handclap: drum(0.3, WORLD, 'samples/HandClap', '01_0[2356]'),
  congalow: drum(0.45, WORLD, 'samples/LowConga', 'v3_\\d+_\\d+'),
  congahigh: drum(0.35, WORLD, 'samples/HighConga', 'v2_\\d+_\\d+'),
  congamute: drum(0.25, WORLD, 'samples/MutedConga', 'v[12]_02_\\d+'),
  bongo: drum(0.3, WORLD, 'samples/Bongos', '[12]_0[12]'),
  doum: drum(0.5, WORLD, 'samples/Darbuka', 'doom_01_0[1-3]'),
  tek: drum(0.3, WORLD, 'samples/Darbuka', 'tak_02_0[1-3]'),
  castanets: drum(0.25, WORLD, 'samples/Castanets', '0[1-3]'),
  claves: drum(0.3, WORLD, 'samples/Claves', '0[1-3]', { tone: 'lowpass=f=5000:p=1' }),
  wood: drum(0.25, 'VCSL', `${VCSL_WOOD}/Woodblock`, 'wood_click_(?:mp|pp_rr\\d)', {
    tone: 'lowpass=f=5000:p=1',
  }),
  logdrum: drum(0.5, 'VCSL', `${VCSL_WOOD}/Slit Drum`, 'LogDrum(?:Lo|Hi)_MedM_v1_rr1_Sum'),
  guiro: drum(0.4, 'VCSL', `${VCSL_WOOD}/Guiro/Legacy`, 'guiro_short[23]?', {
    tone: 'lowpass=f=6000:p=1',
  }),
  sleighbells: drum(0.6, 'VCSL', `${VCSL_WOOD}/Sleigh Bells`, 'Sleighbells_Hit_rr\\d_Mid', {
    tone: 'lowpass=f=8000:p=1',
  }),
  fingercymbal: drum(2, 'VCSL', `${VCSL_WOOD}/Finger Cymbals`, 'Fing_Cymb', {
    tone: 'lowpass=f=6000:p=1',
  }),
  softtriangle: drum(1.8, 'VCSL', `${VCSL_WOOD}/Triangles`, 'Triangle3_Hit_v1_rr\\d_Mid', {
    tone: 'lowpass=f=7000:p=1',
  }),
  cymbal: drum(2.6, 'VCSL', `${VCSL_WOOD}/Suspended Cymbal 1`, 'susCymb1_hit_(?:pp|mp)1', {
    tone: 'lowpass=f=8000:p=1',
  }),
  cymbalswell: drum(2.4, 'VCSL', `${VCSL_WOOD}/Suspended Cymbal 1`, 'susCymb1_cresc_1\\.5s', {
    tone: 'lowpass=f=8000:p=1',
  }),
  marktree: drum(3, 'VCSL', `${VCSL_WOOD}/Mark Trees/Legacy`, 'windchimes_(?:asc1|fastAsc1)', {
    tone: 'lowpass=f=7000:p=1',
  }),
  hammer: drum(0.8, 'VCSL', `${VCSL_WOOD}/Anvil`, 'Anvil_Hit[12]_v1_rr1_Mid', {
    tone: 'lowpass=f=4000:p=1',
  }),
  cowbell: drum(0.35, 'VCSL', `${VCSL_WOOD}/Cowbells`, 'Cowbell2_Muted_v2_rr1_Mid', {
    tone: 'lowpass=f=4000:p=1',
  }),
  tomhigh: drum(0.7, 'VCSL', `${VCSL_DRUM}/Tom 1/Mallet`, 'TomH_HitM_v2_rr\\d_Mid'),
  tomlow: drum(0.9, 'VCSL', `${VCSL_DRUM}/Tom 2/Mallet`, 'TomL_HitM_v2_rr\\d_Mid'),
  timpano: drum(1.6, 'VCSL', `${VCSL_DRUM}/Timpani 1/Hit`, 'Timpani3_Hit_v2_rr\\d_Sum'),
};
