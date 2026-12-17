// Game world: transparent renderer over the webcam, orthographic camera,
// lights and the porcelain bowl at the bottom of the screen.

import * as THREE from 'three';
import { LIGHT_SCALE } from '../shared/three-setup.js';
import { palette } from '../shared/palette.js';

// ── View ────────────────────────────────────────────────────────────────
export const VIEW_H = 10; // world units from the bottom of the screen to the top
const CAMERA_Z = 50;
const CAMERA_NEAR = 0.1;
const CAMERA_FAR = 100;
const MAX_PIXEL_RATIO = 2;

// ── Bowl ────────────────────────────────────────────────────────────────
export const BOWL_R = 1.7; // rim radius
export const BOWL_H = 1.3; // depth from the inside bottom to the rim
export const BOWL_TILT = 0.35; // radians, tips the opening toward the camera
export const BOWL_X = 0;
export const BOWL_Y = -VIEW_H / 2 + 0.35; // bottom of the bowl
// The rim centre after the tilt: the bowl's local (0, BOWL_H, 0) rotated about x.
export const RIM_Y = BOWL_Y + BOWL_H * Math.cos(BOWL_TILT);

const BOWL_PROFILE_STEPS = 24;
const BOWL_SEGMENTS = 48;
const RIM_TUBE = 0.07;
const BAND_TUBE = 0.03;
const BAND_HEIGHT = 0.72; // fraction of BOWL_H
const BROTH_HEIGHT = 0.52; // fraction of BOWL_H
const FOOT_TOP_R = BOWL_R * 0.42;
const FOOT_BOTTOM_R = BOWL_R * 0.38;
const FOOT_H = 0.18;

const PORCELAIN = 0xf3ede2;
const RIM_COLOR = palette.lacquer;
const BAND_COLOR = 0x2f5d9b;
const BROTH_COLOR = 0xc87b34;

// ── Lights ──────────────────────────────────────────────────────────────
const HEMI_SKY = 0xfff4e6;
const HEMI_GROUND = 0x3a2a22;
const HEMI_INTENSITY = 0.85;
const KEY_INTENSITY = 0.9;
const RIM_LIGHT_COLOR = 0xffc89a;
const RIM_LIGHT_INTENSITY = 0.35;

// Screen size in CSS pixels and the matching world width, kept in step by resize().
let screenW = 1;
let screenH = 1;
let viewW = VIEW_H;

/** World width in units: VIEW_H times the screen's aspect ratio. */
export function getViewW() {
  return viewW;
}

// Why orthographic: with no perspective, a world point's screen position is a
// plain linear function of x and y (z doesn't matter). So converting a mouse
// or fingertip position to world space is exact, and an item placed at
// screenToWorld(px, py) is drawn right under that pixel, at any depth.

/** CSS pixel position (from the top-left) → world x/y (centred on 0, y up). */
export function screenToWorld(px, py) {
  return {
    x: (px / screenW - 0.5) * viewW,
    y: (0.5 - py / screenH) * VIEW_H,
  };
}

/** World x/y → CSS pixel position (from the top-left). */
export function worldToScreen(x, y) {
  return {
    x: (x / viewW + 0.5) * screenW,
    y: (0.5 - y / VIEW_H) * screenH,
  };
}

/**
 * Build the renderer, scene, camera, lights and bowl on `canvas`.
 * Returns null if WebGL is unavailable.
 * @param {HTMLCanvasElement} canvas
 */
export function initWorld(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch (err) {
    console.warn('WebGL unavailable, the game world cannot render.', err);
    return null;
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0); // transparent: the webcam shows through

  const scene = new THREE.Scene();

  // Frustum bounds are set in resize().
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, CAMERA_NEAR, CAMERA_FAR);
  camera.position.set(0, 0, CAMERA_Z);
  camera.lookAt(0, 0, 0);

  addLights(scene);

  const bowl = buildBowl();
  scene.add(bowl);

  function resize() {
    screenW = Math.max(1, window.innerWidth);
    screenH = Math.max(1, window.innerHeight);
    viewW = VIEW_H * (screenW / screenH);

    camera.left = -viewW / 2;
    camera.right = viewW / 2;
    camera.top = VIEW_H / 2;
    camera.bottom = -VIEW_H / 2;
    camera.updateProjectionMatrix();

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
    // false: leave the canvas CSS size to game.css.
    renderer.setSize(screenW, screenH, false);
  }
  resize();
  window.addEventListener('resize', resize);

  function render() {
    renderer.render(scene, camera);
  }

  return { renderer, scene, camera, bowl, render };
}

function addLights(scene) {
  scene.add(new THREE.HemisphereLight(HEMI_SKY, HEMI_GROUND, HEMI_INTENSITY * LIGHT_SCALE));

  const key = new THREE.DirectionalLight(0xffffff, KEY_INTENSITY * LIGHT_SCALE);
  key.position.set(3, 6, 10);
  scene.add(key);

  // Warm light from low left, catching the bowl's edge.
  const rim = new THREE.DirectionalLight(RIM_LIGHT_COLOR, RIM_LIGHT_INTENSITY * LIGHT_SCALE);
  rim.position.set(-6, -2, 6);
  scene.add(rim);
}

/** Radius of the bowl wall at a height given as a fraction of BOWL_H. */
function wallRadiusAt(fraction) {
  // The profile is x = R·sin(a), y = H·(1 − cos(a)), so cos(a) = 1 − fraction.
  const cosA = 1 - fraction;
  return BOWL_R * Math.sqrt(1 - cosA * cosA);
}

/**
 * The porcelain bowl: a lathed quarter-ellipse wall, red rim, blue band,
 * broth surface and a foot. The group's origin is the inside bottom, so the
 * rim sits at local y = BOWL_H.
 */
function buildBowl() {
  const group = new THREE.Group();
  group.name = 'bowl';

  const porcelain = new THREE.MeshStandardMaterial({
    color: PORCELAIN,
    roughness: 0.45,
    side: THREE.DoubleSide,
  });

  const profile = [];
  for (let i = 0; i <= BOWL_PROFILE_STEPS; i++) {
    const a = (i / BOWL_PROFILE_STEPS) * (Math.PI / 2);
    profile.push(new THREE.Vector2(BOWL_R * Math.sin(a), BOWL_H * (1 - Math.cos(a))));
  }
  group.add(new THREE.Mesh(new THREE.LatheGeometry(profile, BOWL_SEGMENTS), porcelain));

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(BOWL_R, RIM_TUBE, 12, BOWL_SEGMENTS),
    new THREE.MeshStandardMaterial({ color: RIM_COLOR, roughness: 0.4 }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = BOWL_H;
  group.add(rim);

  const band = new THREE.Mesh(
    new THREE.TorusGeometry(wallRadiusAt(BAND_HEIGHT) + 0.01, BAND_TUBE, 8, BOWL_SEGMENTS),
    new THREE.MeshStandardMaterial({ color: BAND_COLOR, roughness: 0.4 }),
  );
  band.rotation.x = Math.PI / 2;
  band.position.y = BAND_HEIGHT * BOWL_H;
  group.add(band);

  const brothGeometry = new THREE.CircleGeometry(wallRadiusAt(BROTH_HEIGHT) * 0.985, BOWL_SEGMENTS);
  brothGeometry.rotateX(-Math.PI / 2);
  const broth = new THREE.Mesh(
    brothGeometry,
    new THREE.MeshStandardMaterial({ color: BROTH_COLOR, roughness: 0.3 }),
  );
  broth.position.y = BROTH_HEIGHT * BOWL_H;
  group.add(broth);

  const foot = new THREE.Mesh(
    new THREE.CylinderGeometry(FOOT_TOP_R, FOOT_BOTTOM_R, FOOT_H, 40),
    porcelain,
  );
  // Top of the foot tucks just inside the curved base.
  foot.position.y = -FOOT_H / 2 + 0.02;
  group.add(foot);

  group.position.set(BOWL_X, BOWL_Y, 0);
  // Positive x rotation tips the rim toward +z, i.e. toward the camera.
  group.rotation.x = BOWL_TILT;
  return group;
}
