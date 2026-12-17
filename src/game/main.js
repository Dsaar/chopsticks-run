// Game entry: builds the world, wires the HUD and input, and runs the loop.

// Must stay the first import: it sets global colour handling before any
// THREE.Color or material exists.
import '../shared/three-setup.js';

import * as THREE from 'three';
import { initWorld } from './world.js';
import * as hud from './hud.js';
import { initInput, setMouseMode, resolveInput, createCursorView } from './input.js';

const MAX_DT = 0.05;
const MODES = ['camera', 'mouse'];
// Dishes per round. The deck (Stage 7) takes this over.
const TOTAL_DISHES = 15;
const MOUSE_HINT = 'Mouse: hold button to pinch';

/** @type {'menu' | 'playing' | 'ending' | 'results' | 'dead'} */
let state = 'menu';

const world = initWorld(document.getElementById('scene'));
const cursorView = world ? createCursorView(world.scene) : null;

initInput();
hud.update({ caught: 0, missed: 0, spawned: 0, total: TOTAL_DISHES });
hud.setPinch({ label: 'Hand: —', on: false, fill: 0 });

const modeParam = new URLSearchParams(window.location.search).get('mode');
if (modeParam === null) {
  hud.showStartOverlay(begin);
} else {
  begin(MODES.includes(modeParam) ? modeParam : 'mouse');
}

/** Start a round in the given input mode. */
function begin(mode) {
  // Keep the choice in the URL so a reload skips the overlay.
  const url = new URL(window.location.href);
  url.searchParams.set('mode', mode);
  window.history.replaceState(null, '', url);

  if (mode === 'camera') {
    // TODO(Stage 10): start the webcam and hand tracking here.
    console.info('Camera mode arrives with hand tracking (Stage 10). Using the mouse for now.');
  }
  setMouseMode(true);
  startGame();
}

function startGame() {
  hud.hideStartOverlay();
  state = 'playing';
}

// Last values pushed to the pinch panel, so the DOM is only touched on change.
let shownPinch = null;

function showMousePinch(pinching) {
  if (shownPinch === pinching) return;
  shownPinch = pinching;
  hud.setPinch({ label: MOUSE_HINT, on: pinching, fill: pinching ? 1 : 0 });
}

/** Per-frame game logic. */
function update(dt) {
  if (state !== 'playing') {
    cursorView?.update(null);
    return;
  }

  const cursor = resolveInput(dt);
  cursorView?.update(cursor);
  if (cursor.source === 'mouse') showMousePinch(cursor.pinching);

  // TODO(Stage 7+): spawn items and step physics with dt.
}

if (world) {
  const timer = new THREE.Timer();
  // Page Visibility API: no huge delta after the tab was hidden.
  timer.connect(document);

  function tick(timestamp) {
    requestAnimationFrame(tick);
    timer.update(timestamp);
    const dt = Math.min(timer.getDelta(), MAX_DT);
    update(dt);
    world.render();
  }
  requestAnimationFrame(tick);
} else {
  hud.setStatus('This browser can’t run WebGL, so the game can’t draw.');
}
