// Soft sunset clouds: large, flat, faint sprites high behind the ridges,
// drifting slowly sideways.

import * as THREE from 'three';
import { softSpriteTexture } from '../shared/textures.js';

const CLOUD_COUNT = 10;
const CLOUD_COLORS = [0xffd9c2, 0xf4b6c8, 0xcbb3d9]; // peach, pink, lavender
const OPACITY = [0.25, 0.5];
const Y_RANGE = [8, 20];
const Z_RANGE = [-90, -70];
const WIDTH_RANGE = [25, 45];
const HEIGHT_RANGE = [3, 6];
const SPEED_RANGE = [0.03, 0.06]; // units per second
const WRAP_X = 95; // clouds leave at +WRAP_X and come back at -WRAP_X

const between = ([min, max]) => THREE.MathUtils.lerp(min, max, Math.random());

/**
 * @param {THREE.Scene} scene
 * @param {object} [opts]
 * @param {boolean} [opts.drift]  false keeps the clouds still (reduced motion)
 * @returns {{ group: THREE.Group, update: (dt: number) => void }}
 */
export function buildClouds(scene, { drift = true } = {}) {
  const group = new THREE.Group();
  group.name = 'clouds';
  const map = softSpriteTexture();

  for (let i = 0; i < CLOUD_COUNT; i++) {
    const material = new THREE.SpriteMaterial({
      map,
      color: CLOUD_COLORS[i % CLOUD_COLORS.length],
      transparent: true,
      opacity: between(OPACITY),
      fog: false,
      depthWrite: false,
    });
    const cloud = new THREE.Sprite(material);
    // Spread evenly across the wrap span, with a little jitter.
    const x = -WRAP_X + ((i + Math.random() * 0.8) / CLOUD_COUNT) * WRAP_X * 2;
    cloud.position.set(x, between(Y_RANGE), between(Z_RANGE));
    cloud.scale.set(between(WIDTH_RANGE), between(HEIGHT_RANGE), 1);
    cloud.userData.speed = between(SPEED_RANGE);
    group.add(cloud);
  }

  scene.add(group);

  function update(dt) {
    if (!drift) return;
    for (const cloud of group.children) {
      cloud.position.x += cloud.userData.speed * dt;
      if (cloud.position.x > WRAP_X) cloud.position.x -= WRAP_X * 2;
    }
  }

  return { group, update };
}
