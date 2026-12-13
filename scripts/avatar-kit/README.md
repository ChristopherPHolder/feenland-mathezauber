# The avatar kit

`public/models/avatar/kit.glb` holds the rigged parts every 3D avatar is put together from:
a head, hair, hats, bodies, arms and legs that fit one skeleton, and the clips that move it.
`build.mjs` makes it from two free art packs. The packs are not in the repository; the built
file is.

## Sources and licence

Both packs are by Kay Lousberg and released under CC0 1.0 (public domain): they may be used,
changed and shipped without attribution. We credit them anyway.

| Pack                                  | Where                                                     | What we take                                 |
| ------------------------------------- | --------------------------------------------------------- | -------------------------------------------- |
| KayKit Adventurers 2.0 (free version) | <https://kaylousberg.itch.io/kaykit-adventurers>          | heads, hair, hats, bodies, arms, legs, cape  |
| KayKit Character Animations 1.1       | <https://kaylousberg.itch.io/kaykit-character-animations> | idle, walk, run, sit, wave, cheer and others |

Every character in the packs shares one skeleton (`Rig_Medium`, 23 bones), which is why a head,
a body, arms and legs from different characters fit together.

## Rebuilding

1. Download the two packs and unzip them into `.cache/avatar-kit/` (the folder is ignored by
   git; the script finds the files by name anywhere under it).
2. Run `node scripts/avatar-kit/build.mjs`. It prints the parts with their triangle counts, the
   clips, and the size of the file (about 580 kB).
3. Run `vp test run src/app/shared/three/hero`: the tests read the built file.

`--src <folder>` reads the packs from elsewhere, `--out <file>` writes elsewhere, and
`--islands <part>` lists the pieces a head is made of (see below).

## What the script does

- **Cuts heads into islands.** A KayKit head is one mesh: skull, hair, brows, eyes, beard. The
  script splits it into connected pieces and keeps those a part names (`keep`), told apart by
  the colour swatch they use, their size and where they are.
- **Makes the skull a child's.** The kit's head is a grown-up adventurer's in 212 triangles.
  The script subdivides it smooth, draws the jaw in to a chin (`JAW`), and shrinks the nose and
  the ears. `HEAD_SHAPE` in `person.ts` then draws the whole head smaller and narrower: with
  the kit's own proportions the head is a ball as wide as the shoulders.
- **Replaces the textures by a palette.** The packs colour each character from an atlas of
  gradient swatches. The script rewrites every corner's UV: `u` names a _role_ (skin, hair,
  top, trim, shoes …, the `ROLES` list) and `v` keeps the artist's light-to-dark shading. At
  run time `rig/palette.ts` paints one 16 × 2 texture per avatar, so any part takes any colour
  and all parts of an avatar share one material.
- **Copies the clips** the app uses (`CLIPS`), without tracks that never change.
- **Compresses** with meshopt. Quantising gives each part its own inverse bind matrices, so the
  app keeps them per part (`KitPart.inverses`).

## Adding a part

Add a line to `PARTS` (`from` is the character's file, `mesh` the mesh in it, `keep` which
islands to take) and name it where it is worn: `TOPS`, `LEGS` or `KIT_HATS` in
`src/app/shared/three/hero/person/person.ts`, `HAIR_LOOKS` in `person/extras.ts`. Swatches that
have no role yet go in `SWATCHES`; the script stops on one it does not know.
