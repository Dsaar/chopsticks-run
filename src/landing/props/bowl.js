// The bowl on the front ledge, the camera's destination in Stage 4.
// Local origin is the bottom of the bowl's foot.

import * as THREE from 'three';
import { palette, mat } from '../../shared/palette.js';
import { makeSlot } from '../../shared/models.js';
import { ANCHORS } from '../terrain.js';

// ---------- Tunables ----------

const BOWL_WIDTH = 2.5;
const LATHE_SEGMENTS = 48;

// [radius, y] profiles. Outer runs foot → rim, inner runs rim → centre.
const OUTER_PROFILE = [
  [0, 0],
  [0.5, 0],
  [0.56, 0.1],
  [0.92, 0.34],
  [1.15, 0.66],
  [1.25, 0.98],
];
const INNER_PROFILE = [
  [1.17, 0.99],
  [1.08, 0.7],
  [0.86, 0.44],
  [0.45, 0.24],
  [0, 0.2],
];
const RIM = { radius: 1.21, tube: 0.055, y: 0.99 };
const BROTH = { radius: 1.0, y: 0.62 };

const PEDESTAL = { top: 0.85, bottom: 1.0, height: 0.5, sides: 8 };

// ---------- Builders ----------

/** Stone pedestal on the bowl anchor, with the bowl slot on top. */
export function addBowl(scene) {
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(PEDESTAL.top, PEDESTAL.bottom, PEDESTAL.height, PEDESTAL.sides),
    mat(palette.stone, { flatShading: true }),
  );
  pedestal.name = 'bowl-pedestal';
  pedestal.position.copy(ANCHORS.bowl);
  pedestal.position.y += PEDESTAL.height / 2;
  scene.add(pedestal);

  const { x, y, z } = ANCHORS.bowl;
  const slot = makeSlot('bowl', makeBowl(), { width: BOWL_WIDTH, x, y: y + PEDESTAL.height, z, rotY: 0 }, scene);
  return { slot, pedestal };
}

/** Celadon bowl with a cream glaze inside, a red rim and dark broth. */
export function makeBowl() {
  const group = new THREE.Group();
  group.name = 'bowl';

  const lathe = (profile, material) =>
    new THREE.Mesh(
      new THREE.LatheGeometry(
        profile.map(([r, y]) => new THREE.Vector2(r, y)),
        LATHE_SEGMENTS,
      ),
      material,
    );

  group.add(lathe(OUTER_PROFILE, mat(palette.celadon, { roughness: 0.45 })));
  group.add(lathe(INNER_PROFILE, mat(palette.hanji, { roughness: 0.5 })));

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(RIM.radius, RIM.tube, 8, LATHE_SEGMENTS),
    mat(palette.lacquer, { roughness: 0.5 }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = RIM.y;
  group.add(rim);

  const broth = new THREE.Mesh(
    new THREE.CircleGeometry(BROTH.radius, LATHE_SEGMENTS),
    mat(palette.broth, { roughness: 0.3 }),
  );
  broth.rotation.x = -Math.PI / 2;
  broth.position.y = BROTH.y;
  group.add(broth);

  return group;
}
