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
import { buildAtmosphere } from './atmosphere.js';
import { createDive } from './camera.js';

const GAME_MODES = ['camera', 'mouse'];

// Checked once; every animated part of the landing reads this.
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Set by init(): runs the dive (or the quick fade) and then navigates. */
let leaveFor = (url) => window.location.assign(url);

/** Go to the game in the given mode, diving into the bowl on the way. */
export function enterGame(mode) {
  const safeMode = GAME_MODES.includes(mode) ? mode : 'mouse';
  leaveFor(`game.html?mode=${safeMode}`);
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

/**
 * Build the 3D scene. The hero is revealed after the first frame, or at once without WebGL.
 * @returns {{ rig: object, bowl: import('three').Vector3, atmosphere: object } | null}
 *   null when there is no 3D scene to dive through
 */
function startScene() {
  const canvas = document.getElementById('scene');
  const stage = canvas ? createLandingScene(canvas, { reducedMotion }) : null;
  if (!stage) {
    document.body.classList.add('no-webgl', 'ready');
    return null;
  }

  let clouds, props, atmosphere;
  try {
    buildTerrain(stage.scene);
    props = buildProps(stage.scene);
    clouds = buildClouds(stage.scene, { drift: !reducedMotion });
    atmosphere = buildAtmosphere(
      stage.scene,
      {
        lanternLights: props.lanterns.lights,
        fork: props.fork.group,
        bowl: props.bowl.slot.group.position,
      },
      { reducedMotion },
    );
  } catch (err) {
    console.error('Landing scene failed to build, keeping the CSS sky.', err);
    stage.renderer.dispose();
    document.body.classList.add('no-webgl', 'ready');
    return null;
  }

  stage.addUpdater(clouds.update);
  stage.addUpdater(atmosphere.update);
  stage.start({
    onFirstFrame: () => document.body.classList.add('ready'),
  });

  return { rig: stage.cameraRig, bowl: props.bowl.slot.group.position, atmosphere };
}

function init() {
  mountSeal();
  wireDialogs();
  wireEnterButtons();
  const world = startScene();
  leaveFor = createDive({
    rig: world?.rig ?? null,
    bowl: world?.bowl ?? null,
    veil: document.getElementById('veil'),
    reducedMotion,
    onProgress: (eased) => world?.atmosphere.setDive(eased),
  });
}

init();
