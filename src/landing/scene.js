// Landing scene core: renderer, scene, camera rig, lights, resize and the
// render loop that drives every animated part of the landing.

import * as THREE from 'three';
import { gradientTexture } from '../shared/textures.js';
import { LIGHT_SCALE } from '../shared/three-setup.js';
import { createCameraRig } from './camera.js';

const MAX_PIXEL_RATIO = 1.75;
const EXPOSURE = 0.95;
const MAX_DT = 0.05;

const FOG_COLOR = 0xc79cbe;
const FOG_NEAR = 32;
const FOG_FAR = 120;

// Position, target and fov come from the framing in camera.js.
const CAMERA_NEAR = 0.1;
const CAMERA_FAR = 300;

const SKY_STOPS = [
  [0, '#6F5A90'],
  [0.42, '#E19FB4'],
  [0.6, '#F7C78F'],
  [0.72, '#E8A9B0'],
  [1, '#9C7AA8'],
];

/**
 * Build the renderer, scene and camera on `canvas`.
 * Returns null if WebGL is unavailable, so the caller can fall back to the CSS sky.
 * @param {HTMLCanvasElement} canvas
 * @param {object} [opts]
 * @param {boolean} [opts.reducedMotion]  passed on to the camera rig
 */
export function createLandingScene(canvas, { reducedMotion = false } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  } catch (err) {
    console.warn('WebGL unavailable, keeping the CSS sky.', err);
    return null;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = EXPOSURE;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(FOG_COLOR, FOG_NEAR, FOG_FAR);
  scene.background = gradientTexture(SKY_STOPS);

  const camera = new THREE.PerspectiveCamera(50, 1, CAMERA_NEAR, CAMERA_FAR);
  const cameraRig = createCameraRig(camera, { reducedMotion });

  addLights(scene);

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
    // false: leave the canvas CSS size to landing.css.
    renderer.setSize(width, height, false);
    // Re-picks the portrait / tablet / desktop framing.
    cameraRig.setAspect(width / height);
  }
  resize();
  window.addEventListener('resize', resize);

  /** @type {Array<(dt: number, elapsed: number) => void>} */
  const updaters = [];

  /** Register something to animate (clouds, atmosphere...). It runs every frame, before the camera. */
  function addUpdater(fn) {
    updaters.push(fn);
  }

  /**
   * Start the render loop.
   * @param {object} [hooks]
   * @param {() => void} [hooks.onFirstFrame] runs once, after the first render
   */
  function start({ onFirstFrame } = {}) {
    const timer = new THREE.Timer();
    // Page Visibility API: no huge delta after the tab was hidden.
    timer.connect(document);
    let firstFrameDone = false;

    function tick(timestamp) {
      requestAnimationFrame(tick);
      timer.update(timestamp);
      const dt = Math.min(timer.getDelta(), MAX_DT);
      const elapsed = timer.getElapsed();
      for (const update of updaters) update(dt, elapsed);
      cameraRig.update(dt);
      renderer.render(scene, camera);
      if (!firstFrameDone) {
        firstFrameDone = true;
        onFirstFrame?.();
      }
    }
    requestAnimationFrame(tick);
  }

  return { renderer, scene, camera, cameraRig, addUpdater, start };
}

function addLights(scene) {
  const hemi = new THREE.HemisphereLight(0xf2a9bc, 0x2b1e38, 0.55 * LIGHT_SCALE);
  scene.add(hemi);

  // Low sun sitting behind the mountains.
  const sun = new THREE.DirectionalLight(0xffc08e, 1.15 * LIGHT_SCALE);
  sun.position.set(10, 7, -14);
  scene.add(sun);

  // Cool fill from the viewer's side.
  const fill = new THREE.DirectionalLight(0xd6c6ff, 0.38 * LIGHT_SCALE);
  fill.position.set(-8, 9, 14);
  scene.add(fill);
}
