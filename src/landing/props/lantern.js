// Stone lanterns lining the stairs from the palace down to the bowl.
// Local origin is the ground under the lantern.

import * as THREE from 'three';
import { palette, mat } from '../../shared/palette.js';
import { makeSlot } from '../../shared/models.js';
import { LIGHT_SCALE } from '../../shared/three-setup.js';

// ---------- Tunables ----------

const LANTERN_POSITIONS = [
  [-4.6, 0.55, 0.9],
  [-2.9, -1.05, 2.0],
  [-1.0, -2.3, 3.9],
  [-1.5, -2.35, 8.0],
];
const LANTERN_HEIGHT = 1.3;

const LIGHT_INTENSITY = 1.1;
const LIGHT_DISTANCE = 6;
const LIGHT_Y = 0.92; // centre of the light box

const BOX_EMISSIVE_INTENSITY = 1.2;

/**
 * The lanterns' point lights, filled by addLanterns(). Kept so a later
 * stage can flicker them.
 * @type {THREE.PointLight[]}
 */
export const lanternLights = [];

// ---------- Builders ----------

/** Place every lantern with its light. Returns the slots and lights. */
export function addLanterns(scene) {
  const slots = LANTERN_POSITIONS.map(([x, y, z], i) => {
    const slot = makeSlot(`lantern-${i + 1}`, makeLantern(), { height: LANTERN_HEIGHT, x, y, z, rotY: i * 0.4 }, scene);

    const light = new THREE.PointLight(palette.lanternLight, LIGHT_INTENSITY * LIGHT_SCALE, LIGHT_DISTANCE);
    light.position.y = LIGHT_Y;
    slot.group.add(light);
    lanternLights.push(light);
    return slot;
  });
  return { slots, lights: lanternLights };
}

/** Base slab, shaft, platform, glowing light box and a small roof cap. */
export function makeLantern() {
  const group = new THREE.Group();
  group.name = 'lantern';

  const stone = mat(palette.stone, { flatShading: true });
  const glow = mat(palette.lanternBox, {
    emissive: palette.lanternGlow,
    emissiveIntensity: BOX_EMISSIVE_INTENSITY,
  });

  const add = (geometry, material, y, rotY = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.y = y;
    mesh.rotation.y = rotY;
    group.add(mesh);
  };

  add(new THREE.BoxGeometry(0.52, 0.12, 0.52), stone, 0.06); // base slab
  add(new THREE.CylinderGeometry(0.08, 0.1, 0.56, 8), stone, 0.4); // shaft
  add(new THREE.BoxGeometry(0.44, 0.08, 0.44), stone, 0.72); // platform
  add(new THREE.BoxGeometry(0.3, 0.32, 0.3), glow, LIGHT_Y); // light box
  add(new THREE.ConeGeometry(0.34, 0.22, 4), stone, 1.19, Math.PI / 4); // roof cap
  add(new THREE.SphereGeometry(0.05, 8, 6), stone, 1.32); // finial

  return group;
}
