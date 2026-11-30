// Landing page entry: seal logo + favicon, dialogs, the buttons that lead
// into the game, and the 3D dusk scene behind it all.

// Must stay the first import: it sets global colour handling before any
// THREE.Color or material exists.
import '../shared/three-setup.js';
import { SEAL_SVG, applySealFavicon } from '../shared/seal.js';
import { createLandingScene } from './scene.js';
import { buildTerrain } from './terrain.js';
import { buildClouds } from './clouds.js';
import { buildProps } from './props/index.js';

const GAME_MODES = ['camera', 'mouse'];

/**
 * Go to the game in the given mode. Kept as its own function so a later
 * stage can swap in the camera dive before navigating.
 */
export function enterGame(mode) {
  const safeMode = GAME_MODES.includes(mode) ? mode : 'mouse';
  window.location.href = `game.html?mode=${safeMode}`;
}

function mountSeal() {
  for (const el of document.querySelectorAll('[data-seal]')) {
    el.innerHTML = SEAL_SVG;
  }
  applySealFavicon();
}

function wireDialogs() {
  for (const button of document.querySelectorAll('[data-open]')) {
    const dialog = document.getElementById(button.dataset.open);
    if (!(dialog instanceof HTMLDialogElement)) continue;
    button.addEventListener('click', () => dialog.showModal());
  }

  // A click whose target is the <dialog> itself landed on the backdrop,
  // because all visible content sits inside .modal__inner.
  for (const dialog of document.querySelectorAll('dialog')) {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  }
}

function wireEnterButtons() {
  for (const button of document.querySelectorAll('[data-enter]')) {
    button.addEventListener('click', () => enterGame(button.dataset.enter));
  }
}

/** Build the 3D scene. The hero is revealed after the first frame, or at once without WebGL. */
function startScene() {
  const canvas = document.getElementById('scene');
  const stage = canvas ? createLandingScene(canvas) : null;
  if (!stage) {
    document.body.classList.add('no-webgl', 'ready');
    return;
  }

  let clouds;
  try {
    buildTerrain(stage.scene);
    buildProps(stage.scene);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    clouds = buildClouds(stage.scene, { drift: !reducedMotion });
  } catch (err) {
    console.error('Landing scene failed to build, keeping the CSS sky.', err);
    stage.renderer.dispose();
    document.body.classList.add('no-webgl', 'ready');
    return;
  }

  stage.start({
    onFrame: (dt) => clouds.update(dt),
    onFirstFrame: () => document.body.classList.add('ready'),
  });
}

mountSeal();
wireDialogs();
wireEnterButtons();
startScene();
