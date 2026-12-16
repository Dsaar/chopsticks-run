// Landing camera: framing per aspect ratio, the intro push-in, pointer
// parallax, and the dive into the bowl when the player presses Play.

import * as THREE from 'three';

// ---------- Tunables ----------

const PORTRAIT_MAX_ASPECT = 0.9;
const TABLET_MAX_ASPECT = 1.35;

const FRAMINGS = {
  portrait: { pos: new THREE.Vector3(-2, 3, 27), look: new THREE.Vector3(-2.2, -2.8, 0), fov: 46 },
  tablet: { pos: new THREE.Vector3(0.2, 2, 23), look: new THREE.Vector3(-0.2, 0, 0), fov: 40 },
  desktop: { pos: new THREE.Vector3(1.6, 1.8, 20), look: new THREE.Vector3(1, 0, 0), fov: 38 },
};

const INTRO_DURATION = 2.8; // seconds
const INTRO_BACK = 4.5; // starts this much further back along the view line
const INTRO_RISE = 1.4; // and this much higher

const PARALLAX_SMOOTHING = 3; // k in 1 - exp(-k * dt)
const PARALLAX_X = 0.7;
const PARALLAX_Y = -0.35;

const DIVE_MS = 2000; // wall-clock, so a slow GPU can't stretch it
const DIVE_ARC_RISE = 1.2; // the Bézier midpoint sits this much higher...
const DIVE_ARC_FORWARD = 1.5; // ...and this much closer to the bowl than the straight-line midpoint
const DIVE_END_OFFSET = new THREE.Vector3(0, 1.05, 0.25); // just above the rim, from the bowl's foot
const DIVE_LOOK_HEIGHT = 0.62; // the broth surface, from the bowl's foot
const DIVE_FOV_WIDEN = 0.45;
const VEIL_START = 0.7; // the veil fades in over the last 30% of the dive
const REDUCED_FADE_MS = 350;

// ---------- Easing ----------

const easeOutCubic = (x) => 1 - (1 - x) ** 3;
const easeInOutCubic = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const clamp01 = (x) => Math.min(1, Math.max(0, x));

export function framingFor(aspect) {
  if (aspect < PORTRAIT_MAX_ASPECT) return FRAMINGS.portrait;
  if (aspect < TABLET_MAX_ASPECT) return FRAMINGS.tablet;
  return FRAMINGS.desktop;
}

// ---------- Camera rig ----------

/**
 * Drives `camera` every frame. Call setAspect() on resize and update(dt) once
 * per frame before rendering.
 * @param {THREE.PerspectiveCamera} camera
 * @param {object} [opts]
 * @param {boolean} [opts.reducedMotion]  no intro, no parallax
 */
export function createCameraRig(camera, { reducedMotion = false } = {}) {
  let base = framingFor(camera.aspect);
  let introTime = reducedMotion ? INTRO_DURATION : 0;

  const pointer = new THREE.Vector2(); // target, in [-1, 1]
  const smoothed = new THREE.Vector2();
  const pos = new THREE.Vector3();
  const back = new THREE.Vector3();
  const look = new THREE.Vector3();

  /** @type {null | { start: number, from: THREE.Vector3, mid: THREE.Vector3, to: THREE.Vector3,
   *  fromLook: THREE.Vector3, toLook: THREE.Vector3, fromFov: number,
   *  onProgress?: (p: number, eased: number) => void, onDone?: () => void, done: boolean }} */
  let dive = null;

  if (!reducedMotion) {
    window.addEventListener('pointermove', (event) => {
      pointer.set((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1);
    });
  }

  function setAspect(aspect) {
    camera.aspect = aspect;
    base = framingFor(aspect);
    if (!dive) camera.fov = base.fov;
    camera.updateProjectionMatrix();
  }

  function update(dt) {
    if (dive) {
      updateDive();
      return;
    }

    // Intro: start back and up, ease out into the base framing.
    introTime = Math.min(INTRO_DURATION, introTime + dt);
    const remaining = 1 - easeOutCubic(introTime / INTRO_DURATION);
    back.subVectors(base.pos, base.look).normalize().multiplyScalar(INTRO_BACK * remaining);
    pos.copy(base.pos).add(back);
    pos.y += INTRO_RISE * remaining;

    if (!reducedMotion) {
      smoothed.lerp(pointer, 1 - Math.exp(-PARALLAX_SMOOTHING * dt));
      pos.x += PARALLAX_X * smoothed.x;
      pos.y += PARALLAX_Y * smoothed.y;
    }

    camera.position.copy(pos);
    look.copy(base.look);
    camera.lookAt(look);
  }

  function updateDive() {
    const p = clamp01((performance.now() - dive.start) / DIVE_MS);
    const e = easeInOutCubic(p);

    // Quadratic Bézier: from → mid (control point) → to.
    const u = 1 - e;
    camera.position
      .copy(dive.from)
      .multiplyScalar(u * u)
      .addScaledVector(dive.mid, 2 * u * e)
      .addScaledVector(dive.to, e * e);
    look.lerpVectors(dive.fromLook, dive.toLook, e);
    camera.lookAt(look);
    camera.fov = dive.fromFov * (1 + DIVE_FOV_WIDEN * e);
    camera.updateProjectionMatrix();

    dive.onProgress?.(p, e);
    if (p >= 1 && !dive.done) {
      dive.done = true;
      dive.onDone?.();
    }
  }

  /**
   * Fly from wherever the camera is now down into the bowl.
   * @param {THREE.Vector3} bowl  world position of the bowl's foot
   * @param {object} [hooks]
   * @param {(p: number, eased: number) => void} [hooks.onProgress]  p is linear time 0..1
   * @param {() => void} [hooks.onDone]  called once, at p = 1
   */
  function startDive(bowl, { onProgress, onDone } = {}) {
    if (dive) return;
    const from = camera.position.clone();
    const to = bowl.clone().add(DIVE_END_OFFSET);

    const mid = from.clone().lerp(to, 0.5);
    const forward = new THREE.Vector3(to.x - from.x, 0, to.z - from.z);
    if (forward.lengthSq() > 0) mid.addScaledVector(forward.normalize(), DIVE_ARC_FORWARD);
    mid.y += DIVE_ARC_RISE;

    dive = {
      start: performance.now(),
      from,
      mid,
      to,
      fromLook: look.clone(),
      toLook: bowl.clone().setY(bowl.y + DIVE_LOOK_HEIGHT),
      fromFov: camera.fov,
      onProgress,
      onDone,
      done: false,
    };
  }

  /** Back to the settled base framing (after returning via the Back button). */
  function reset() {
    dive = null;
    introTime = INTRO_DURATION;
    camera.fov = base.fov;
    camera.updateProjectionMatrix();
  }

  return { setAspect, update, startDive, reset };
}

// ---------- Leaving the page ----------

/**
 * Wire the dive to the page: fade the UI, run the camera into the bowl, veil
 * the screen and navigate. Without a rig (no WebGL) or under reduced motion
 * it just fades the veil quickly and goes.
 * @param {object} opts
 * @param {ReturnType<typeof createCameraRig> | null} opts.rig
 * @param {THREE.Vector3 | null} opts.bowl
 * @param {HTMLElement | null} opts.veil
 * @param {boolean} opts.reducedMotion
 * @param {(eased: number) => void} [opts.onProgress]  e.g. thicken the steam
 * @returns {(url: string) => void} call with the destination
 */
export function createDive({ rig, bowl, veil, reducedMotion, onProgress }) {
  let leaving = false;
  let fadeTimer = 0;

  const setVeil = (opacity) => {
    if (veil) veil.style.opacity = String(opacity);
  };

  function go(url) {
    if (leaving) return; // ignore extra clicks while diving
    leaving = true;

    for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
    document.body.classList.add('leaving');

    if (!rig || !bowl || reducedMotion) {
      if (veil) veil.style.transition = `opacity ${REDUCED_FADE_MS}ms linear`;
      setVeil(1);
      fadeTimer = window.setTimeout(() => window.location.assign(url), REDUCED_FADE_MS);
      return;
    }

    rig.startDive(bowl, {
      onProgress: (p, e) => {
        setVeil(clamp01((p - VEIL_START) / (1 - VEIL_START)));
        onProgress?.(e);
      },
      onDone: () => window.location.assign(url),
    });
  }

  // Coming back with the Back button restores the page from the bfcache
  // mid-veil; put everything back as it was.
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    window.clearTimeout(fadeTimer);
    leaving = false;
    rig?.reset();
    onProgress?.(0);
    if (veil) veil.style.transition = 'none';
    setVeil(0);
    document.body.classList.remove('leaving');
  });

  return go;
}
