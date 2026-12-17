# Chopsticks Run

Two sticks, one bowl, zero forks. A webcam chopstick game.

## Credits & inspiration

Inspired by [Fork Not Found](https://chaeyeoncreates.github.io/chopsticks/) by **chaeyeoncreates**, a chopstick-simulator game jam entry. This is a learning project that borrows the core idea (pinch falling food with your fingers into a bowl via webcam hand tracking), with its own art, levels and design. All credit for the original concept goes to the original author.

## Tech stack

- [Vite](https://vite.dev/): dev server and multi-page build
- [Three.js](https://threejs.org/): 3D rendering
- [MediaPipe Tasks Vision](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker): in-browser hand tracking

## Getting started

```bash
npm install
npm run dev
```

Open the local URL Vite prints (usually http://localhost:5173).

> **Webcam note:** browsers only allow camera access on secure origins, so use `https://` or `localhost`. Opening the dev server through a LAN IP over plain `http` will block the webcam.

Other scripts:

- `npm run build` builds both pages to `dist/`
- `npm run preview` serves the production build

## Project structure

```
chopsticks-run/
├── CLAUDE.md           # project context + rules for Claude
├── index.html          # landing page entry
├── game.html           # game entry
├── vite.config.js      # multi-page config
├── public/
│   ├── food_facts.json # item names, categories, fun facts + Wikipedia sources
│   └── models/         # 3D models (empty for now)
└── src/
    ├── styles/
    │   ├── tokens.css  # design tokens: palette, sky, fonts
    │   ├── landing.css # landing page layout, buttons, dialogs
    │   └── game.css    # game layers (webcam, vignette, canvas), HUD, start overlay
    ├── shared/
    │   ├── seal.js     # seal logo SVG + favicon helper
    │   ├── three-setup.js # global colour handling + LIGHT_SCALE (import first)
    │   ├── palette.js  # palette as hex numbers + mat() material helper
    │   ├── textures.js # canvas textures (sky gradient, soft sprites, petal, roof stripes)
    │   ├── models.js   # model slots: procedural fallbacks a .glb can replace later
    │   └── random.js   # seeded PRNG so procedural scenery is stable
    ├── landing/
    │   ├── main.js     # landing entry: dialogs, enter buttons, starts the scene
    │   ├── scene.js    # renderer, camera, lights, fog, sky, resize, render loop
    │   ├── camera.js   # framing per aspect ratio, intro push-in, parallax, dive into the bowl
    │   ├── atmosphere.js # petals, valley mist, bowl steam, lantern flicker, ghostly fork
    │   ├── terrain.js  # ridges, snow-capped far range, water, cliffs, terrace, stairs + prop anchors
    │   ├── clouds.js   # drifting sunset cloud sprites
    │   └── props/
    │       ├── index.js   # buildProps(): adds every prop below
    │       ├── hanok.js   # palace hall + makeRoof() curved roof
    │       ├── bridge.js  # arched bridge over the lake
    │       ├── lantern.js # stone lanterns + their point lights
    │       ├── tree.js    # blossom trees
    │       ├── bowl.js    # bowl on its stone pedestal
    │       └── fork.js    # the hovering fork + FORK_HOME
    └── game/
        ├── main.js     # game entry: mode from ?mode=, start overlay, state machine, render loop
        ├── input.js    # pointer listeners, active-source pick, smoothed cursor + its 3D visual
        ├── world.js    # transparent renderer, ortho camera, screen↔world mapping, lights, bowl
        ├── items.js    # item data (+ built-in fallback), shuffled deck, primitive meshes, falling motion
        └── hud.js      # stats, pinch meter, status line, start overlay, floating popups
```

## Design

"Gyeongbokgung palace at dusk", in dancheong colours. Tokens live in [`src/styles/tokens.css`](src/styles/tokens.css).

| Token | Hex | Use |
| --- | --- | --- |
| `--plum` | `#2E1F3B` | text, dark buttons, dialogs |
| `--plum-soft` | `#4E3B5E` | secondary text |
| `--jade` | `#2F7D6B` | Korean subtitle, accuracy |
| `--lacquer` | `#B8322A` | seal logo, stamp, missed |
| `--gold` | `#E2B04A` | focus outline, accents |
| `--hanji` | `#F3E6C4` | cream paper, primary button |
| `--celadon` | `#A9CFBC` | spare accent |

- Sky (`--sky`): `#7A6497 → #E3A2B6 → #F6C690 → #B98AB4`. Fog (`--fog`): `#C79CBE`.
- Fonts (Google Fonts): **Nanum Myeongjo** 400/700/800 as `--serif` for titles and captions, **Gowun Dodum** as `--sans` for UI text.

### How the landing scene works

- **Colour and lighting.** [`src/shared/three-setup.js`](src/shared/three-setup.js) is the first import on both pages. It turns `THREE.ColorManagement` off, so hex colours go straight into the lighting maths the way three.js did before r152, rather than being converted from sRGB to linear first. It also exports `LIGHT_SCALE = Math.PI`, which every light intensity is multiplied by to match the legacy (pre-r155) light units. Together they give the brighter, flatter, painterly dusk we want instead of the darker physically based default. Output is still sRGB with ACES Filmic tone mapping, and canvas textures still declare `SRGBColorSpace`.
- **Tone mapping.** The renderer outputs sRGB and uses ACES Filmic tone mapping at exposure 0.95, which softens the bright sunset highlights and keeps the lit colours from clipping.
- **Fog.** Linear fog in `#C79CBE` starts at 32 units and is total at 120. The three mountain ridges sit at different depths, so each one fades a little more into the haze, giving depth without any extra geometry.
- **Canvas gradient sky.** The sky is a 2×1024 canvas drawn with a vertical gradient and used as `scene.background`, so it costs one tiny texture. About ±1.5/255 of random noise is added per pixel to break up visible colour bands.
- **Clouds and snow.** Ten flat, faint sprite clouds in peach, pink and lavender drift very slowly behind the ridges (they stay still with reduced motion). The farthest ridge is built as a vertex-coloured grid that fades from lavender to snow near the highest peaks. The lake plane is large enough that fog fully dissolves its far edge, so there is no hard horizon. If WebGL isn't available, the page adds `no-webgl` to `<body>` and the CSS gradient behind the canvas stands in.
- The hero text fades in only after the first frame has rendered, so it never appears over a blank canvas.
- **Render loop.** `scene.js` runs one `requestAnimationFrame` loop with a `THREE.Timer`, `dt` clamped to 0.05 s. The timer is connected to the document, so switching tabs doesn't produce one giant time step on return. Modules register with `addUpdater(fn)`, which is called with `(dt, elapsed)` each frame. The camera rig always updates last, just before the render.
- **Camera.** [`src/landing/camera.js`](src/landing/camera.js) picks a framing from the aspect ratio on every resize: portrait (< 0.9), tablet (< 1.35) or desktop. The intro starts 4.5 units further back along the view line and 1.4 higher, and eases into the framing over 2.8 s. Pointer parallax is smoothed with `1 - exp(-3·dt)`.
- **The dive.** Pressing Play fades the UI (`body.leaving`) and flies the camera along a quadratic Bézier into the bowl over exactly 2 s of wall-clock time (`performance.now()`), so a slow GPU can't stretch it. The Bézier's control point is the halfway point, raised 1.2 and pushed 1.5 toward the bowl. The fov widens by 45%, the steam thickens, and the `#veil` closes over the last 30% before `game.html?mode=…` opens. Coming back with the Back button resets the camera, veil and UI.
- **Model slots.** Every prop lives in a named slot made by `makeSlot(name, fallback, place, parent)` in [`src/shared/models.js`](src/shared/models.js). The slot is a Group placed at `place` (`x`, `y`, `z`, `rotY`) that holds a procedural fallback built in code, and it records `{ group, fallback, place }`, where `place.width` or `place.height` is the size a real model should be scaled to. In Stage 12 a `.glb` from `public/models/` can swap in for the fallback inside the same Group. Lights belong to the slot group rather than the fallback, so they survive the swap.

## Working with Claude

This project is built stage by stage with [Claude Code](https://claude.com/claude-code). [`CLAUDE.md`](CLAUDE.md) holds the project context and the rules Claude follows: the stage-by-stage workflow, code conventions, design tokens, game rules and asset/privacy guidelines. Read it before contributing.

## Roadmap

- [x] Stage 0: Project setup
- [x] Stage 1: Landing page shell
- [x] Stage 2: Landing 3D terrain
  - [x] Stage 2.5: Brighter dusk look
- [x] Stage 3: Landing props
- [x] Stage 4: Atmosphere + camera dive
- [x] Stage 5: Game shell + HUD
- [x] Stage 6: Mouse input
- [x] Stage 7: Items + deck
- [ ] Stage 8: Grab + physics + sound
- [ ] Stage 9: Hazards + fact card
- [ ] Stage 10: Hand tracking
- [ ] Stage 11: Results card
- [ ] Stage 12: 3D models
- [ ] Stage 13: Polish + final README

## Features

- Landing page with How to play and Credits dialogs
- Procedural dusk landscape (ridges, water, low-poly cliffs)
- Soft sunset clouds and snow-capped far peaks
- Procedural hanok palace with curved roof, arched bridge, stone lanterns, blossom trees, bowl and fork
- Falling petals, drifting mist, bowl steam, flickering lanterns and a ghostly fork
- Intro push-in and mouse parallax
- Camera dive into the bowl when you press Play
- Game page with frosted HUD and porcelain bowl
- Smoothed cursor with pinch feedback
- 15-dish shuffled deck with speed ramp
- Floating "Miss" popups when a dish falls off the screen

## Food

Each round deals 15 dishes from a shuffled deck: 7 standard, 4 heavy and 4 slippery. Dishes fall a little faster, and arrive a little more often, as the round goes on.

| Item | Behaviour |
| --- | --- |
| Salmon nigiri | Standard |
| Tamago | Standard |
| Gyoza | Standard |
| Stone tofu | Heavy: lags behind your hand when carried (Stage 8) |
| Cherry tomato | Slippery: can squirt out of your grip; open your fingers before grabbing again (Stage 8) |

Names, fun facts and their Wikipedia sources live in [`public/food_facts.json`](public/food_facts.json), along with the hazards used from Stage 9. The facts are paraphrased from Wikipedia (CC BY-SA 4.0). `src/game/items.js` carries a copy of the same data as a fallback in case the fetch fails, so keep the two in step when editing.

Until Stage 12 the dishes are primitive stand-ins built in code (a rice ball with a salmon slice, a nori-banded omelette block, a half-disc dumpling, a grey metallic cube, a glossy red sphere).

## Controls

- **Landing page:** move the mouse to tilt the view a little. Press **Play**, **Start with Camera** or **Play with Mouse** to dive into the bowl and start the game.
- **Mouse:** move to aim, hold the left button to pinch, release to drop.

### Reduced motion

If your system asks for reduced motion (`prefers-reduced-motion: reduce`), the landing page keeps still. The camera starts in place with no push-in and no parallax. Petals (fewer of them), mist and clouds don't move, and the lanterns don't flicker. The fork stays put and only fades gently, and the steam keeps rising. Pressing Play skips the dive: the screen fades to plum in 0.35 s and the game opens. In the game, popups like "Miss" fade in place instead of popping and drifting up.
