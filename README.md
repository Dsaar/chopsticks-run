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
│   └── models/         # 3D models (empty for now)
└── src/
    ├── styles/
    │   ├── tokens.css  # design tokens: palette, sky, fonts
    │   └── landing.css # landing page layout, buttons, dialogs
    ├── shared/
    │   └── seal.js     # seal logo SVG + favicon helper
    ├── landing/
    │   └── main.js     # landing entry: dialogs, enter buttons, favicon
    └── game/
        └── main.js     # game entry module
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

## Working with Claude

This project is built stage by stage with [Claude Code](https://claude.com/claude-code). [`CLAUDE.md`](CLAUDE.md) holds the project context and the rules Claude follows: the stage-by-stage workflow, code conventions, design tokens, game rules and asset/privacy guidelines. Read it before contributing.

## Roadmap

- [x] Stage 0: Project setup
- [x] Stage 1: Landing page shell
- [ ] Stage 2: Landing 3D terrain
- [ ] Stage 3: Landing props
- [ ] Stage 4: Atmosphere + camera dive
- [ ] Stage 5: Game shell + HUD
- [ ] Stage 6: Mouse input
- [ ] Stage 7: Items + deck
- [ ] Stage 8: Grab + physics + sound
- [ ] Stage 9: Hazards + fact card
- [ ] Stage 10: Hand tracking
- [ ] Stage 11: Results card
- [ ] Stage 12: 3D models
- [ ] Stage 13: Polish + final README

## Features

- Landing page with How to play and Credits dialogs

## Controls

_None yet._
