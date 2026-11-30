// The "missing" fork, hovering beside the bowl. Its materials are
// transparent so a later stage can fade it in and out.
// Local origin is the middle of the fork; the tines point up.

import * as THREE from 'three';
import { palette, mat } from '../../shared/palette.js';
import { makeSlot } from '../../shared/models.js';
import { ANCHORS } from '../terrain.js';

// ---------- Tunables ----------

const FORK_HEIGHT = 1.3;
const HANDLE_SIZE = [0.09, 0.76, 0.035];
const BASE_SIZE = [0.36, 0.1, 0.04];
const TINE_SIZE = [0.035, 0.44, 0.03];
const TINE_COUNT = 4;

/** Where the fork hovers: just left of and above the bowl, tilted a little. */
export const FORK_HOME = Object.freeze({
  position: Object.freeze(new THREE.Vector3(ANCHORS.bowl.x - 1.9, ANCHORS.bowl.y + 2.4, ANCHORS.bowl.z + 0.2)),
  rotY: 0.25,
  tilt: 0.22, // rotation about z, leaning toward the bowl
});

// ---------- Builders ----------

export function addFork(scene) {
  const { x, y, z } = FORK_HOME.position;
  const slot = makeSlot('fork', makeFork(), { height: FORK_HEIGHT, x, y, z, rotY: FORK_HOME.rotY }, scene);
  slot.group.rotation.z = -FORK_HOME.tilt;
  return slot;
}

export function makeFork() {
  const group = new THREE.Group();
  group.name = 'fork';

  const metal = mat(palette.steel, {
    metalness: 0.6,
    roughness: 0.3,
    transparent: true,
    opacity: 1,
  });

  const bottom = -FORK_HEIGHT / 2;
  const [, handleH] = HANDLE_SIZE;
  const [baseW, baseH] = BASE_SIZE;
  const [, tineH] = TINE_SIZE;

  const handle = new THREE.Mesh(new THREE.BoxGeometry(...HANDLE_SIZE), metal);
  handle.position.y = bottom + handleH / 2;

  const base = new THREE.Mesh(new THREE.BoxGeometry(...BASE_SIZE), metal);
  base.position.y = bottom + handleH + baseH / 2;
  group.add(handle, base);

  const tineGeo = new THREE.BoxGeometry(...TINE_SIZE);
  const inset = TINE_SIZE[0] / 2;
  for (let i = 0; i < TINE_COUNT; i++) {
    const tine = new THREE.Mesh(tineGeo, metal);
    tine.position.set(
      THREE.MathUtils.lerp(-baseW / 2 + inset, baseW / 2 - inset, i / (TINE_COUNT - 1)),
      bottom + handleH + baseH + tineH / 2,
      0,
    );
    group.add(tine);
  }
  return group;
}
