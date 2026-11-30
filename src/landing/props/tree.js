// Cherry blossom trees: a bark trunk with one branch and a canopy of pink
// low-poly clusters. Local origin is the base of the trunk.

import * as THREE from 'three';
import { palette, mat } from '../../shared/palette.js';
import { makeSlot } from '../../shared/models.js';
import { mulberry32 } from '../../shared/random.js';

// ---------- Tunables ----------

const TREE_HEIGHT = 3.4; // at scale 1, for the slot

const TRUNK_HEIGHT = 2.0;
const TRUNK_RADII = [0.11, 0.2]; // top, bottom
const TRUNK_LEAN = 0.08;

const CANOPY_COUNT = 11;
const CANOPY_RADIUS = [0.55, 0.9];
const CANOPY_CENTER = [0.15, 2.45, 0];
const CANOPY_SPREAD = [1.25, 0.5, 0.95]; // half-extents of the cluster cloud

// [x, y, z, scale, rotY, seed]
const TREE_LAYOUT = [
  [-2.3, 0.55, -3.6, 1.0, 0.3, 11], // beside the palace
  [-10.2, 0.4, -6.6, 1.4, 1.1, 23], // behind the palace
  [-5.3, -2.9, 3.3, 0.75, 2.0, 37], // by the stairs, left of the fork
];

// ---------- Builders ----------

export function addTrees(scene) {
  return TREE_LAYOUT.map(([x, y, z, scale, rotY, seed], i) => {
    const tree = makeTree(seed);
    tree.scale.setScalar(scale);
    return makeSlot(`tree-${i + 1}`, tree, { height: TREE_HEIGHT * scale, x, y, z, rotY }, scene);
  });
}

/** One blossom tree. `seed` fixes the canopy layout. */
export function makeTree(seed = 1) {
  const group = new THREE.Group();
  group.name = 'tree';
  const rand = mulberry32(seed);
  const between = ([min, max]) => THREE.MathUtils.lerp(min, max, rand());

  const bark = mat(palette.bark);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(...TRUNK_RADII, TRUNK_HEIGHT, 7), bark);
  trunk.position.y = TRUNK_HEIGHT / 2;
  trunk.rotation.z = -TRUNK_LEAN;
  group.add(trunk);

  const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 1.1, 6), bark);
  branch.position.set(-0.38, 1.6, 0.05);
  branch.rotation.z = 0.95;
  group.add(branch);

  const blossom = mat(palette.blossom, { flatShading: true, roughness: 0.9 });
  const [cx, cy, cz] = CANOPY_CENTER;
  const [sx, sy, sz] = CANOPY_SPREAD;
  for (let i = 0; i < CANOPY_COUNT; i++) {
    const cluster = new THREE.Mesh(new THREE.IcosahedronGeometry(between(CANOPY_RADIUS), 0), blossom);
    cluster.position.set(cx + (rand() * 2 - 1) * sx, cy + (rand() * 2 - 1) * sy, cz + (rand() * 2 - 1) * sz);
    cluster.rotation.set(rand() * Math.PI, rand() * Math.PI, 0);
    group.add(cluster);
  }
  return group;
}
