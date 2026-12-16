// Landing atmosphere: falling petals, valley mist, steam over the bowl,
// flickering lanterns and the ghostly hovering fork.

import * as THREE from 'three';
import { petalTexture, softSprite } from '../shared/textures.js';

// ---------- Tunables ----------

// Petals
const PETAL_COUNT = 240;
const PETAL_COUNT_REDUCED = 60;
const PETAL_SIZE = 0.2;
const PETAL_ALPHA_TEST = 0.05;
const PETAL_SPAWN = { x: [-16, 18], y: [-4, 11], z: [-8, 11] };
const PETAL_RESPAWN = { x: [-18, 14], y: [9, 12] };
const PETAL_FLOOR = -4.4;
const PETAL_FALL = [0.25, 0.6]; // units per second
const PETAL_SWAY_SPEED = [0.4, 1.2]; // radians per second
const PETAL_SWAY = 0.35; // sideways sway amplitude, units per second
const PETAL_DRIFT = 0.18; // steady drift to the right, units per second

// Valley mist
const MIST_COUNT = 12;
const MIST_COLOR = 'rgba(246,228,240,0.9)';
const MIST_OPACITY = [0.16, 0.3];
const MIST_WIDTH = [10, 18];
const MIST_HEIGHT = [2.5, 4];
const MIST_Y = [-6.0, -4.8]; // just over the lake (water sits at y -6.6)
const MIST_Z = [-24, 2];
const MIST_SPEED = [0.08, 0.22]; // units per second
const MIST_WRAP = { from: 26, to: -22 };

// Steam
const STEAM_COUNT = 7;
const STEAM_COLOR = 'rgba(255,255,255,1)';
const STEAM_RATE = 0.22; // cycles per second
const STEAM_BASE_Y = 1.0; // the bowl rim, above the bowl slot's origin
const STEAM_RISE = 2.0;
const STEAM_SWAY = { x: 0.25, z: 0.15 };
const STEAM_SCALE = { start: 0.5, grow: 1.4 };
const STEAM_OPACITY = 0.32;
const STEAM_OPACITY_DIVE = 0.55;

// Lantern flicker, as a multiplier on each light's own intensity
const FLICKER_A = { speed: 7.3, amount: 0.08 };
const FLICKER_B = { speed: 13.1, amount: 0.05 };

// The missing fork
const FORK_BOB = { speed: 1.3, amount: 0.12 };
const FORK_SPIN = 0.6; // radians per second about y
const FORK_SWAY = { speed: 0.9, amount: 0.06 }; // radians about z
const FORK_OPACITY = { base: 0.55, swing: 0.35, speed: 2.1, min: 0.12 };
const FORK_GLITCH = { speed: 17, threshold: 0.97, drop: 0.4 };
// Under reduced motion the fork stays put and only breathes slowly.
const FORK_OPACITY_REDUCED = { base: 0.5, swing: 0.12, speed: 0.8 };

const between = ([min, max]) => THREE.MathUtils.lerp(min, max, Math.random());

// ---------- Builder ----------

/**
 * Add every atmospheric effect to the scene.
 * @param {THREE.Scene} scene
 * @param {object} props
 * @param {THREE.PointLight[]} props.lanternLights
 * @param {THREE.Object3D} props.fork  the fork's slot group
 * @param {THREE.Vector3} props.bowl  world position of the bowl slot (the foot of the bowl)
 * @param {object} [opts]
 * @param {boolean} [opts.reducedMotion]
 * @returns {{ update: (dt: number, t: number) => void, setDive: (progress: number) => void }}
 */
export function buildAtmosphere(scene, { lanternLights, fork, bowl }, { reducedMotion = false } = {}) {
  const petals = makePetals(scene, reducedMotion ? PETAL_COUNT_REDUCED : PETAL_COUNT);
  const mist = makeMist(scene);
  const steam = makeSteam(scene, bowl);
  const lanterns = makeLanterns(lanternLights);
  const ghost = makeFork(fork);

  function update(dt, t) {
    if (!reducedMotion) {
      petals.update(dt, t);
      mist.update(dt);
      lanterns.update(t);
    }
    steam.update(dt);
    ghost.update(t, reducedMotion);
  }

  return { update, setDive: steam.setDive };
}

// ---------- Petals ----------

function makePetals(scene, count) {
  const positions = new Float32Array(count * 3);
  const fall = new Float32Array(count);
  const sway = new Float32Array(count);
  const phase = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = between(PETAL_SPAWN.x);
    positions[i * 3 + 1] = between(PETAL_SPAWN.y);
    positions[i * 3 + 2] = between(PETAL_SPAWN.z);
    fall[i] = between(PETAL_FALL);
    sway[i] = between(PETAL_SWAY_SPEED);
    phase[i] = Math.random() * Math.PI * 2;
  }

  const geometry = new THREE.BufferGeometry();
  const attribute = new THREE.BufferAttribute(positions, 3);
  attribute.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', attribute);

  const material = new THREE.PointsMaterial({
    map: petalTexture(),
    size: PETAL_SIZE,
    transparent: true,
    depthWrite: false,
    alphaTest: PETAL_ALPHA_TEST,
  });

  const points = new THREE.Points(geometry, material);
  points.name = 'petals';
  // Petals move every frame, so the spawn-time bounding sphere goes stale.
  points.frustumCulled = false;
  scene.add(points);

  function update(dt, t) {
    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      positions[ix + 1] -= fall[i] * dt;
      positions[ix] += (Math.sin(t * sway[i] + phase[i]) * PETAL_SWAY + PETAL_DRIFT) * dt;
      if (positions[ix + 1] < PETAL_FLOOR) {
        positions[ix] = between(PETAL_RESPAWN.x);
        positions[ix + 1] = between(PETAL_RESPAWN.y);
      }
    }
    attribute.needsUpdate = true;
  }

  return { update };
}

// ---------- Mist ----------

function makeMist(scene) {
  const group = new THREE.Group();
  group.name = 'mist';
  const map = softSprite(MIST_COLOR);
  const span = MIST_WRAP.from - MIST_WRAP.to;

  for (let i = 0; i < MIST_COUNT; i++) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map,
        transparent: true,
        opacity: between(MIST_OPACITY),
        depthWrite: false,
      }),
    );
    // Spread evenly across the wrap span, with a little jitter.
    const x = MIST_WRAP.to + ((i + Math.random() * 0.8) / MIST_COUNT) * span;
    sprite.position.set(x, between(MIST_Y), between(MIST_Z));
    sprite.scale.set(between(MIST_WIDTH), between(MIST_HEIGHT), 1);
    sprite.userData.speed = between(MIST_SPEED);
    group.add(sprite);
  }
  scene.add(group);

  function update(dt) {
    for (const sprite of group.children) {
      sprite.position.x += sprite.userData.speed * dt;
      if (sprite.position.x > MIST_WRAP.from) sprite.position.x -= span;
    }
  }

  return { update };
}

// ---------- Steam ----------

function makeSteam(scene, bowl) {
  const group = new THREE.Group();
  group.name = 'steam';
  const map = softSprite(STEAM_COLOR);
  const puffs = [];

  for (let i = 0; i < STEAM_COUNT; i++) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map, transparent: true, opacity: 0, depthWrite: false }),
    );
    group.add(sprite);
    puffs.push({ sprite, t: i / STEAM_COUNT });
  }
  scene.add(group);

  let peakOpacity = STEAM_OPACITY;

  function update(dt) {
    puffs.forEach((puff, i) => {
      puff.t = (puff.t + STEAM_RATE * dt) % 1;
      const { t, sprite } = puff;
      sprite.position.set(
        bowl.x + Math.sin(t * 5 + i) * STEAM_SWAY.x,
        bowl.y + STEAM_BASE_Y + t * STEAM_RISE,
        bowl.z + Math.cos(t * 4 + i) * STEAM_SWAY.z,
      );
      const scale = STEAM_SCALE.start + t * STEAM_SCALE.grow;
      sprite.scale.set(scale, scale, 1);
      sprite.material.opacity = Math.sin(t * Math.PI) * peakOpacity;
    });
  }

  /** 0 = normal steam, 1 = the thick steam at the end of the camera dive. */
  function setDive(progress) {
    peakOpacity = THREE.MathUtils.lerp(STEAM_OPACITY, STEAM_OPACITY_DIVE, progress);
  }

  return { update, setDive };
}

// ---------- Lanterns ----------

function makeLanterns(lights) {
  const base = lights.map((light) => light.intensity);

  function update(t) {
    lights.forEach((light, i) => {
      const flicker =
        1.0 +
        Math.sin(t * FLICKER_A.speed + i * 2) * FLICKER_A.amount +
        Math.sin(t * FLICKER_B.speed + i) * FLICKER_B.amount;
      light.intensity = base[i] * flicker;
    });
  }

  return { update };
}

// ---------- Fork ----------

function makeFork(group) {
  const home = group.position.clone();
  const homeRotY = group.rotation.y;
  const homeRotZ = group.rotation.z;

  const materials = new Set();
  group.traverse((obj) => {
    if (!obj.material) return;
    for (const m of [].concat(obj.material)) {
      m.transparent = true;
      materials.add(m);
    }
  });

  const setOpacity = (value) => {
    for (const m of materials) m.opacity = value;
  };

  function update(t, still) {
    if (still) {
      const o = FORK_OPACITY_REDUCED;
      setOpacity(o.base + o.swing * Math.sin(t * o.speed));
      return;
    }

    group.position.y = home.y + Math.sin(t * FORK_BOB.speed) * FORK_BOB.amount;
    group.rotation.y = homeRotY + t * FORK_SPIN;
    group.rotation.z = homeRotZ + Math.sin(t * FORK_SWAY.speed) * FORK_SWAY.amount;

    const glitch = Math.sin(t * FORK_GLITCH.speed) > FORK_GLITCH.threshold ? -FORK_GLITCH.drop : 0;
    const o = FORK_OPACITY;
    setOpacity(Math.max(o.min, o.base + o.swing * Math.sin(t * o.speed) + glitch));
  }

  return { update };
}
