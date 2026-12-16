# CLAUDE.md

Guidance for Claude when working in this repository. Read this first, then `README.md`.

## Project

**Chopsticks Run** is a learning recreation of "Fork Not Found", the game-jam entry at https://chaeyeoncreates.github.io/chopsticks/ (by chaeyeoncreates). Use the name "Chopsticks Run" (package name `chopsticks-run`) everywhere in our own code, UI and docs. Use "Fork Not Found" only when crediting the original game. The project has two pages:

- `index.html`: a 3D landing page showing a Korean palace (Gyeongbokgung) at dusk. It has falling petals, mist, a steaming bowl and a flickering "missing" fork. Pressing Play flies the camera down into the bowl.
- `game.html`: a webcam chopstick game. The player pinches thumb and index finger to grab falling food and drops it into a bowl. There are 15 dishes per round. Bowling a non-food item ends the round. Playing with the mouse is the fallback.

The project is built **one stage at a time** from a 14-stage plan. The roadmap checklist in `README.md` is the source of truth for what is done.

## Commands

```bash
npm install        # install dependencies
npm run dev        # dev server (the webcam needs localhost or https)
npm run build      # production build to dist/
npm run preview    # serve the production build locally
```

## Tech stack

- Vite multi-page app (`index.html` + `game.html`), vanilla JavaScript ES modules, no framework.
- `three` from npm, current release. Import addons from `three/addons/...` (e.g. `three/addons/loaders/GLTFLoader.js`).
- `@mediapipe/tasks-vision` for hand tracking (HandLandmarker, VIDEO mode). Added in Stage 10.
- Google Fonts: **Nanum Myeongjo** (serif) and **Gowun Dodum** (sans).

## Structure

```
index.html, game.html     page markup only; logic lives in src/
public/food_facts.json    item data + fun facts (Stage 7)
public/models/            optional .glb files (Stage 12)
src/styles/               tokens.css, landing.css, game.css, result.css
src/shared/               palette.js, seal.js, textures.js, models.js
src/landing/              main.js, scene.js, terrain.js, props/, atmosphere.js, camera.js
src/game/                 main.js, world.js, input.js, hands.js, items.js,
                          physics.js, audio.js, hud.js, result.js
```

Some of these files don't exist yet. Each stage creates its own.

## Workflow rules

1. **Do only the stage you're asked to do.** Don't build ahead into later stages. If the prompt says a feature comes later, don't add it now. Leaving a placeholder or a TODO is fine.
2. **Update `README.md` at the end of every stage.** Tick the stage in the Roadmap and add to Features and Controls as the prompt says. Refresh Project structure if files were added.
3. **Verify before finishing.** Run `npm run build` and confirm there are no errors. Mention anything I should check by hand in the browser.
4. **End with a commit message** in Conventional Commits style (e.g. `feat(game): ...`, `feat(landing): ...`, `chore: ...`, `docs: ...`). **Don't run `git commit` or `git push` yourself.** I commit after testing.
5. **Don't add hosting or deploy setup.** No GitHub Pages, no Actions deploy workflows, no `base` path config for hosting.
6. If something in a prompt conflicts with this file or with existing code, say so and ask. Don't silently pick one.

## Code conventions

- Small, focused ES modules with named exports. Keep logic out of the HTML files.
- Use the **modern three.js API**: `renderer.outputColorSpace = THREE.SRGBColorSpace` and `texture.colorSpace = THREE.SRGBColorSpace`. Never use `outputEncoding` or `sRGBEncoding`.
- **Match the original's colours (it used three.js r128).** `src/shared/three-setup.js` sets `THREE.ColorManagement.enabled = false` and exports `LIGHT_SCALE = Math.PI`. Import it first in every page entry. Multiply **every** light intensity by `LIGHT_SCALE`. Use colour hex values from the plan as-is. Don't re-enable colour management or "correct" colours to compensate, or the scene goes dark and muddy again.
- No CDN `<script>` tags for libraries. Everything comes through npm imports. The one exception is MediaPipe's WASM files and hand model, which load from their official URLs at runtime.
- Animation loops: `requestAnimationFrame`, a `THREE.Timer` (not the deprecated `THREE.Clock`), and `dt` clamped to `0.05`. Call `timer.connect(document)` once, then `timer.update(timestamp)` at the start of each frame before reading `getDelta()` / `getElapsed()`. Use frame-rate-independent maths, e.g. `1 - Math.exp(-k * dt)` for smoothing and `1 - (1 - p) ** (dt * 60)` for per-frame chances.
- Put tunable numbers (gravity, pinch thresholds, speeds) as named constants at the top of their module.
- Dispose geometries and materials of removed objects, but never dispose shared/cloned model resources (`userData.shared = true`).
- Respect `prefers-reduced-motion` on both pages: fewer or no particles, no parallax or dive, no card/stamp animations.
- Accessibility: native `<dialog>` for modals, visible focus rings (gold), `aria-hidden` on decorative canvases and SVGs, and screen-reader text for the results seal.

## Design system

Dancheong colours in dusk light. They are defined as CSS variables in `src/styles/tokens.css` and as hex numbers in `src/shared/palette.js`:

| Token | Hex | Use |
| --- | --- | --- |
| `--plum` | `#2E1F3B` | text, dark buttons, dialogs |
| `--plum-soft` | `#4E3B5E` | secondary text |
| `--jade` | `#2F7D6B` | Korean subtitle, accuracy |
| `--lacquer` | `#B8322A` | seal logo, stamp, missed |
| `--gold` | `#E2B04A` | focus outline, accents |
| `--hanji` | `#F3E6C4` | cream paper, primary button |
| `--celadon` | `#A9CFBC` | spare accent |

- Sky gradient: `#7A6497 → #E3A2B6 → #F6C690 → #B98AB4`. Fog: `#C79CBE`.
- The game HUD is a separate dark, warm theme (frosted `rgba(20,14,10,.62)` panels, mint `#6EE7A0` for caught/pinch, coral `#FF7A6B` for missed) so the webcam feed stays readable.
- The results card reuses the landing tokens: a hanji paper texture, a dancheong stripe band, and a red ink seal with an SVG turbulence filter.

## Game rules (reference)

- **Deck:** 15 food items (7 standard, 4 heavy, 4 slippery) plus 5 hazards, shuffled. The first item served is always food. Hazards don't count toward the 15, and dodging one is not a miss.
- **Food:** nigiri, tamago and gyoza are standard. Stone tofu is heavy and lags behind the hand. Cherry tomato is slippery: it can squirt out, and you must open your fingers before re-grabbing.
- **Hazards:** look-alikes (soap ≈ tofu, golf ball ≈ nigiri, marble ≈ tomato, rubber duck ≈ tamago) plus a battery, sock, light bulb and clothespin. Bowling one ends the round.
- **Grades by accuracy:** ≥90 명인 (master), ≥70 합격 (pass), ≥40 주의 (caution), else 포크 (fork). A hazard death gets 실격 (disqualified).

## Assets, content and privacy

- Branding: the landing title is "Chopsticks Run" with the Korean line "젓가락 런". The seal logo still shows a fork with a missing tine, a nod to the original.

- **Never hotlink or copy the original game's assets** (its Krea-generated models, images or URLs) or its written jokes. Every 3D object has a procedural fallback built in code. Real models are optional and go in `public/models/`.
- Write all copy, fun facts, grade titles and hazard "death lines" in our own words. Fun facts are paraphrased from Wikipedia (CC BY-SA 4.0) with the source URL kept in `food_facts.json`.
- Webcam video is processed locally only. Never upload, record or store it.