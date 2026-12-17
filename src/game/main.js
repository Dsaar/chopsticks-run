// Game entry: builds the world, wires the HUD and input, and runs the loop.

// Must stay the first import: it sets global colour handling before any
// THREE.Color or material exists.
import '../shared/three-setup.js';

import * as THREE from 'three';
import { initWorld, worldToScreen, VIEW_H } from './world.js';
import * as hud from './hud.js';
import { initInput, setMouseMode, resolveInput, createCursorView } from './input.js';
import {
  DECK_SIZE,
  FIRST_SPAWN_DELAY,
  buildDeck,
  spawnInterval,
  spawnItem,
  stepFalling,
  isMissed,
  removeItem,
  loadItemData,
} from './items.js';

const MAX_DT = 0.05;
const MODES = ['camera', 'mouse'];
const MOUSE_HINT = 'Mouse: hold button to pinch';

/** @type {'menu' | 'playing' | 'ending' | 'results' | 'dead'} */
let state = 'menu';

const world = initWorld(document.getElementById('scene'));
const cursorView = world ? createCursorView(world.scene) : null;

/** Everything about the current round. Reset by resetRound(). */
const round = {
  deck: [],
  /** @type {import('./items.js').Item[]} */
  items: [],
  spawned: 0,
  caught: 0,
  missed: 0,
  time: 0, // seconds since the round started
  nextSpawnAt: FIRST_SPAWN_DELAY,
};

// Facts aren't shown until Stage 9; the built-in copy covers us meanwhile.
loadItemData();

initInput();
refreshStats();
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
  resetRound();
  state = 'playing';
}

function resetRound() {
  if (world) for (const item of round.items) removeItem(world.scene, item);
  round.deck = buildDeck();
  round.items = [];
  round.spawned = 0;
  round.caught = 0;
  round.missed = 0;
  round.time = 0;
  round.nextSpawnAt = FIRST_SPAWN_DELAY;
  refreshStats();
}

function refreshStats() {
  hud.update({ caught: round.caught, missed: round.missed, spawned: round.spawned, total: DECK_SIZE });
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

  round.time += dt;
  spawnDue();
  stepItems(dt);

  if (round.deck.length === 0 && round.items.length === 0) endRound();
}

/** Serve the next card from the deck once its time has come. */
function spawnDue() {
  if (round.deck.length === 0 || round.time < round.nextSpawnAt) return;
  const kind = round.deck.pop();
  round.items.push(spawnItem(world.scene, kind, round.spawned));
  round.spawned++;
  round.nextSpawnAt += spawnInterval(round.spawned);
  refreshStats();
}

/** Move every item; drop the ones that fell off the bottom as misses. */
function stepItems(dt) {
  for (let i = round.items.length - 1; i >= 0; i--) {
    const item = round.items[i];
    // TODO(Stage 8): held, dropping and bowled modes.
    if (item.mode === 'falling') stepFalling(item, dt, round.time);

    if (isMissed(item)) {
      const at = worldToScreen(item.mesh.position.x, -VIEW_H / 2);
      hud.pop('Miss', at.x, at.y, 'var(--coral)');
      removeItem(world.scene, item);
      round.items.splice(i, 1);
      round.missed++;
      refreshStats();
    }
  }
}

function endRound() {
  state = 'results';
  // TODO(Stage 11): show the results card.
  console.log('Round over', {
    caught: round.caught,
    missed: round.missed,
    dishes: DECK_SIZE,
    accuracy: round.caught / DECK_SIZE,
  });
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
