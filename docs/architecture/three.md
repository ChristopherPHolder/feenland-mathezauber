# 3D worlds: quality and tools

How the Three.js worlds are built so they look good and stay fast, and the tools for looking
inside one. The avatar is the worked example. See also [players](players.md) for what the avatar
is, and `scripts/avatar-kit/README.md` for where its model comes from.

## The parts

- **`Stage`** (`src/app/shared/three/stage.ts`) owns the renderer, scene, camera, a key and a
  fill light, resizing, the frame loop and clean-up. A world extends it and writes `update`.
- **`Kit`** (`shared/three/toy-kit.ts`) makes and shares materials and shapes: `mat`, `blob`,
  `shape(key, build)`, and `bake(key, build)`, which merges a group into one mesh.
- **`ThreeStage`** (`shared/three/three-stage.ts`) is the component that hosts a world and
  falls back to a flat picture without WebGL. It covers itself with the app's loader until the
  world has drawn ([loading](loading.md)).
- **Time in the scene**: `time-gone.ts` turns the share a countdown has left into how much has gone
  (`goneOf`), follows it calmly and goes back fast (`followGone`), and gives things that go one
  after the other their turn (`turnOf`). `LightPool` draws a dark that closes in round lights,
  `BurningCandle` a candle that burns down, `Snores` the "Zz" over whoever is asleep.

## A world behind the whole page

A game's scene should fill the screen, with the bars and the controls floating in front of it, not
sit in a box. `behindPage` on `app-three-stage` does that for a game that has a box layout:

1. Put `behindPage` on the stage.
2. Give the play area the class `stage-area`, the box round the stage `stage-box` and the panel
   with the controls `stage-card`. A row of points and progress that is not a `ui-play-bar` gets
   `stage-bar`. `src/styles.css` styles them, but only while the game's root
   (`.game`) wears `on-stage`, which the stage sets. Without WebGL it does not, and the flat scene
   keeps its box. Add `stage-fill` beside `stage-area` when the scene should take all the height an
   upright screen has left over the controls; without it the box keeps its own shape. Set
   `--card-room` on the play area to the height of the card with a hint in it, so the scene does not
   jump when a hint comes.
3. No element between `.game` and the stage may clip (`overflow: hidden`), have a ground of its
   own or make a stacking context: the canvas lies behind them all.
4. Build scenery past the edges. On a sideways iPad nearly half of the picture is beside the box,
   on an upright one the ground goes on below it.

The world notices nothing. `width`, `height`, the camera and everything it projects onto the screen
stay those of the box, so buttons laid over the scene keep their place; `Stage.spread` only widens
the picture while it is drawn (`shared/three/spread.ts`). A game may set `--stage-gap` on `.game`
when it lays its parts out in a grid. On a phone on its side that is less than 350 pixels high, and
in an upright window of less than 600, a `stage-card` that is too tall scrolls, because the page
itself does not. The Clock Tower, the Calendar House, the Giant's Scales, the Fairy Bakery, the
Mountain Gondola, the Gem Mine, the Fairy Market, the Treasure Castle, the Magic Cauldron, the
Hundred Garden, the Riddle Express, the Wishing Fair, the Penguin Ferry, the Lantern Lake, the
Fairy Picnic, the Dragon Post, the Beaver Bridge, the Dragon Meadows, the Pattern Weaver, the
Suitcase, the Story Theatre, the Glass Workshop, the Star Catcher, the Mushroom Drums, the Magic
Walls, the Hungry Crocodile, the Flying Carpets, the Deep Dive, Turtle Land, Caterpillar Jam,
Washing Day, Who Is Still Awake?, the Runaway Planets, the Sleepy Robots, the Meerkat Dig, Around
the World, the Snow Dogs, the Nut Machine, the Butterfly Ball, the Picky Monsters, the Pop-up
Book, the X-ray Clinic, the Little Wilderness, the Dark Doll's House, the Time Museum, the Ghost Hotel, Wet Paint!, the Sunbeam Palace, the Music Box, the Bathtub Harbour, the Wandering Library, the Growing Farm and Agent Chameleon work like this. The castle, the duels, the
fireworks and the meadow came before it and lay their worlds out themselves.

## What makes a world look good

These are the things that moved the avatar from "toy blocks" to a character, in the order they
paid off.

1. **Use modelled, rigged art for characters.** Spheres and capsules cannot give a face, hands
   or a walk. The avatar is a skinned model with real animation clips (`AnimationMixer`); the
   code only blends them (`Person.base`, `blend`, `once`).
2. **Light from an environment, not only from lamps.** A `RoomEnvironment` run through
   `PMREMGenerator` as `scene.environment` gives every surface soft light from all sides and
   round shapes a visible form. Keep `environmentIntensity` near 0.6 and let the key light do
   the shadows.
3. **Tone-map.** `toneMapping: 'neutral'` in `StageOptions` rolls highlights off instead of
   clipping them and keeps pastel colours close to how they were picked.
4. **A key light with a tight shadow, and a rim light.** Fit the shadow camera to the subject,
   2048 map for a hero close-up, `shadow.bias` about -0.0005 and `normalBias` about 0.02 against
   acne. A cool light from behind separates the figure from the background.
5. **Smooth normals where the art is low-poly.** A subdivided head with averaged normals reads
   as skin; the same triangles flat-shaded read as a toy.
6. **Colour through a palette texture.** One material for all parts of a character, a tiny
   `DataTexture` repainted when the look changes. No material is rebuilt, no shader recompiled.

## What keeps it fast

- **Draw calls first.** Watch `calls` in the inspector. Share materials (the kit does), merge
  static groups with `kit.bake`, use `InstancedMesh` for crowds.
- **Share geometry.** Shapes come from the kit by key; a second avatar adds meshes, not
  geometry. The avatar kit is fetched once (`avatarKit()`), 580 kB with meshopt.
- **Let `Stage` adapt.** It lowers the pixel ratio, then the shadow map, while frames come
  slowly. A shader that sizes points by pixel ratio must read it again in `update`.
- **Dispose what you make.** `disposeTree` frees a subtree; skinned meshes also own a
  `Skeleton`. `geometries` and `textures` in the inspector must not grow while you play.
- **Lazy-load.** `GLTFLoader`, the meshopt decoder and the renderer for avatar pictures are
  dynamic imports; no game pays for them before it needs them.

## The inspector

While developing (`vp dev`), add `?three` to any URL once. It stays on for that browser tab;
`?three=off` ends it. Every `Stage` then gets a panel
(`shared/three/dev/stage-inspector.ts`):

- **Frame**: frames per second, draw calls, triangles, live geometries and textures, the pixel
  ratio the stage has adapted to, and a switch for adapting.
- **Look**: tone mapping, exposure, environment strength.
- **Lights**: the key light's strength, colour and place, the fill light, shadow softness and
  bias.
- **Helpers**: a free camera (drag to orbit, wheel to zoom; the world's own camera carries on
  underneath), skeletons, the shadow camera's box, wireframe, a grid with axes, and two buttons
  that log the scene tree and the current settings to the console, ready to paste into code.

`window.__three` is the newest stage (`__three.scene`, `__three.camera`, `__three.renderer`),
for the console.

None of this is in a production build: the import sits behind `import.meta.env.DEV`.

### Other tools

- **Three.js DevTools** (browser extension, <https://github.com/threejs/three-devtools>): a
  scene tree with editable objects and materials. Three.js announces every scene and renderer
  to it, so it needs no code here.
- **Spector.js** (browser extension): captures one frame and lists every WebGL call with its
  state and shaders. Use it when a draw call is unexpected or something renders black.
- **Chrome's Performance panel** with the GPU track, and `chrome://gpu` to confirm hardware
  acceleration, for frame-time problems the meters do not explain.
- **`gltf-transform inspect file.glb`** (`npx @gltf-transform/cli inspect`): what is in a
  model file and what each part costs.

## Checking a change

Screenshots of WebGL need a real GPU path: use Playwright with headless Chrome
(`--use-angle=swiftshader`), not the preview snapshot. Judge animation from frames taken at
known times, and look at phone, tablet portrait and tablet landscape.
