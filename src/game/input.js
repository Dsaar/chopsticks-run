// Input: tracks the mouse (and, from Stage 10, the hand), picks the active
// source each frame and smooths it into one cursor. Also draws that cursor.

import * as THREE from 'three';
import { screenToWorld } from './world.js';

// ── Tuning ──────────────────────────────────────────────────────────────
const MOUSE_IDLE_MS = 2000; // the mouse counts as active this long after it last moved
const SMOOTHING = 22; // k in 1 - exp(-k·dt); higher follows the target more tightly

// ── Cursor visual ───────────────────────────────────────────────────────
const CURSOR_Z = 4; // in front of the bowl and the items
const DOT_RADIUS = 0.15;
const DOT_EMISSIVE_INTENSITY = 0.35;
const RING_INNER = 0.32;
const RING_OUTER = 0.38;
const RING_SEGMENTS = 48;
const RING_OPACITY = 0.6;
const RING_PINCH_SCALE = 0.75;
const IDLE_COLOR = 0xffffff;
const PINCH_COLOR = 0x6ee7a0; // HUD mint

/** Raw mouse state, written by the pointer listeners. */
export const mouse = {
  target: { x: 0, y: 0 }, // world position under the pointer
  down: false, // primary button (or touch / pen contact) held
  seen: false, // at least one pointer event has given us a position
  lastMove: -Infinity, // performance.now() of the last move or press
};

/** The smoothed cursor the game reads. */
export const cursor = {
  x: 0,
  y: 0,
  active: false,
  pinching: false,
  source: 'none', // 'hand' | 'mouse' | 'none'
};

// Set by the start flow: in mouse mode the mouse stays active even when idle.
let mouseMode = false;
// Last pointer position in CSS pixels, so the world target can be
// recomputed after a resize without waiting for the next move.
let clientX = 0;
let clientY = 0;
let listening = false;

export function setMouseMode(on) {
  mouseMode = on;
}

export function isMouseMode() {
  return mouseMode;
}

/** Attach the window listeners. Safe to call more than once. */
export function initInput() {
  if (listening) return;
  listening = true;

  window.addEventListener('pointermove', (e) => {
    trackPointer(e);
  });
  window.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return; // left button, or touch / pen contact
    trackPointer(e);
    mouse.down = true;
  });
  window.addEventListener('pointerup', (e) => {
    if (e.button !== 0) return;
    trackPointer(e);
    mouse.down = false;
  });
  window.addEventListener('pointercancel', () => {
    mouse.down = false;
  });
  // A release outside the window never reaches us, so let go on blur.
  window.addEventListener('blur', () => {
    mouse.down = false;
  });
}

function trackPointer(e) {
  clientX = e.clientX;
  clientY = e.clientY;
  mouse.target = screenToWorld(clientX, clientY);
  mouse.seen = true;
  mouse.lastMove = performance.now();
}

/** Hand tracking source. TODO(Stage 10): read the MediaPipe hand here. */
function readHand() {
  return { active: false, x: 0, y: 0, pinching: false };
}

function readMouse() {
  if (!mouse.seen) return { active: false, x: 0, y: 0, pinching: false };
  mouse.target = screenToWorld(clientX, clientY);
  const recent = performance.now() - mouse.lastMove < MOUSE_IDLE_MS;
  return {
    active: mouseMode || recent || mouse.down,
    x: mouse.target.x,
    y: mouse.target.y,
    pinching: mouse.down,
  };
}

/**
 * Pick the active source (hand first, then mouse) and move the cursor toward
 * it. Snaps when the source changes or the cursor was inactive.
 * @param {number} dt seconds since the last frame
 * @returns {typeof cursor}
 */
export function resolveInput(dt) {
  let source = 'none';
  let input = readHand();
  if (input.active) {
    source = 'hand';
  } else {
    input = readMouse();
    if (input.active) source = 'mouse';
  }

  if (source === 'none') {
    cursor.active = false;
    cursor.pinching = false;
    cursor.source = 'none';
    return cursor;
  }

  if (!cursor.active || cursor.source !== source) {
    cursor.x = input.x;
    cursor.y = input.y;
  } else {
    const k = 1 - Math.exp(-SMOOTHING * dt);
    cursor.x += (input.x - cursor.x) * k;
    cursor.y += (input.y - cursor.y) * k;
  }
  cursor.active = true;
  cursor.pinching = input.pinching;
  cursor.source = source;
  return cursor;
}

/**
 * The on-screen cursor: a small glowing dot inside a thin ring. Both turn
 * mint and the ring tightens while pinching.
 * @param {THREE.Scene} scene
 */
export function createCursorView(scene) {
  const group = new THREE.Group();
  group.name = 'cursor';
  group.position.z = CURSOR_Z;
  group.visible = false;

  const dotMaterial = new THREE.MeshStandardMaterial({
    color: IDLE_COLOR,
    emissive: IDLE_COLOR,
    emissiveIntensity: DOT_EMISSIVE_INTENSITY,
    roughness: 0.5,
  });
  const dot = new THREE.Mesh(new THREE.SphereGeometry(DOT_RADIUS, 20, 14), dotMaterial);
  group.add(dot);

  const ringMaterial = new THREE.MeshBasicMaterial({
    color: IDLE_COLOR,
    transparent: true,
    opacity: RING_OPACITY,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(RING_INNER, RING_OUTER, RING_SEGMENTS), ringMaterial);
  group.add(ring);

  scene.add(group);

  let wasPinching = null;

  /** Mirror the cursor state. Pass null to hide it. */
  function update(c) {
    if (!c || !c.active) {
      group.visible = false;
      return;
    }
    group.visible = true;
    group.position.x = c.x;
    group.position.y = c.y;

    if (c.pinching !== wasPinching) {
      wasPinching = c.pinching;
      const color = c.pinching ? PINCH_COLOR : IDLE_COLOR;
      dotMaterial.color.setHex(color);
      dotMaterial.emissive.setHex(color);
      ringMaterial.color.setHex(color);
      ring.scale.setScalar(c.pinching ? RING_PINCH_SCALE : 1);
    }
  }

  return { group, update };
}
