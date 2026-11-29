// Landing scene core: renderer, scene, camera, lights, resize and render loop.

import * as THREE from 'three';
import { gradientTexture } from '../shared/textures.js';
import { LIGHT_SCALE } from '../shared/three-setup.js';

const MAX_PIXEL_RATIO = 1.75;
const EXPOSURE = 0.95;
const MAX_DT = 0.05;

const FOG_COLOR = 0xc79cbe;
const FOG_NEAR = 32;
const FOG_FAR = 120;

const CAMERA_FOV = 38;
const CAMERA_NEAR = 0.1;
const CAMERA_FAR = 300;
const CAMERA_POSITION = new THREE.Vector3(1.6, 1.8, 20);
const CAMERA_TARGET = new THREE.Vector3(1, 0, 0);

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
 */
export function createLandingScene(canvas) {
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

  const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, CAMERA_NEAR, CAMERA_FAR);
  camera.position.copy(CAMERA_POSITION);
  camera.lookAt(CAMERA_TARGET);

  addLights(scene);

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
    // false: leave the canvas CSS size to landing.css.
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  /**
   * Start the render loop.
   * @param {object} [hooks]
   * @param {(dt: number, elapsed: number) => void} [hooks.onFrame] runs before each render
   * @param {() => void} [hooks.onFirstFrame] runs once, after the first render
   */
  function start({ onFrame, onFirstFrame } = {}) {
    const clock = new THREE.Clock();
    let firstFrameDone = false;

    function tick() {
      requestAnimationFrame(tick);
      const dt = Math.min(clock.getDelta(), MAX_DT);
      onFrame?.(dt, clock.elapsedTime);
      renderer.render(scene, camera);
      if (!firstFrameDone) {
        firstFrameDone = true;
        onFirstFrame?.();
      }
    }
    requestAnimationFrame(tick);
  }

  return { renderer, scene, camera, start };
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
