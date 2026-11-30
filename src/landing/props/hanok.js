// Hanok palace hall on the terrace: stone plinths, red pillars, glowing
// lattice doors, dancheong bands and two curved tiled roofs.
// Local origin is the terrace top; the front faces +z.

import * as THREE from 'three';
import { palette, mat } from '../../shared/palette.js';
import { stripeTexture } from '../../shared/textures.js';
import { makeSlot } from '../../shared/models.js';
import { LIGHT_SCALE } from '../../shared/three-setup.js';
import { ANCHORS } from '../terrain.js';

// ---------- Tunables ----------

const PALACE_WIDTH = 8.8; // widest part (lower roof), for the slot

// Two stacked stone plinths, bottom first: [width, height, depth].
const PLINTHS = [
  [8.4, 0.3, 5.4],
  [7.6, 0.25, 4.6],
];
const FLOOR_Y = PLINTHS[0][1] + PLINTHS[1][1];

const PILLAR_XS = [-3, -1.5, 0, 1.5, 3];
const PILLAR_Z = 1.7; // rows at ±PILLAR_Z
const PILLAR_RADIUS = 0.13;
const PILLAR_TOP = 2.8;

const WALL_TOP = 2.2;
const BACK_WALL_Z = -1.55;
const DOOR_Z = 1.15; // doors sit back from the front pillars, leaving a porch
const DOOR_BOTTOM = 0.62;
const DOOR_TOP = 2.1;
const DOOR_WIDTH = 1.38;
const DOOR_GLOW = 0.85;
const LATTICE_COLUMNS = 3; // vertical mullions per door
const LATTICE_ROWS = 4; // horizontal mullions per door
const MULLION = 0.035;

// Dancheong bands under the eaves, bottom to top: [height, colour, thickness].
const BANDS = [
  [0.2, palette.jade, 0.3],
  [0.04, palette.lacquer, 0.32],
  [0.16, palette.jadeDeep, 0.3],
];
const BAND_BOTTOM = 2.2;
const BRACKET_COUNT = 14;
const BRACKET_SIZE = 0.13;

const ROOF_SEGMENTS = 32;
const ROOF_RIDGE_HALF = 0.4; // |u| below this is the flat ridge line
const ROOF_SLOPE_POWER = 1.6; // concave Korean slope
const ROOF_CORNER_POWER = 5; // how tightly the corner sweep hugs the corners
const ROOF_LIP = 0.16; // eave lip, as a fraction of `lift`
const ROOF_LIP_POWER = 7;
const ROOF_TILE_REPEAT = [5, 1];

// [W, D, H, lift, y]
const LOWER_ROOF = [8.8, 5.8, 0.95, 0.8, 2.8];
const UPPER_ROOF = [6.8, 4.0, 1.55, 0.9, 4.3];

// Small red upper storey between the roofs: [width, height, depth], bottom y.
const STOREY_SIZE = [4.0, 1.15, 2.0];
const STOREY_BOTTOM = 3.15;
const STOREY_WINDOW_XS = [-1.2, 0, 1.2];
const STOREY_WINDOW_SIZE = [0.72, 0.42];
const STOREY_WINDOW_Y = 3.85;

const RIDGE_BEAM_SIZE = [2.9, 0.22, 0.26];
const RIDGE_END_SIZE = [0.34, 0.42, 0.3];
const RIDGE_END_TILT = 0.32;

const DOOR_LIGHT_COLOR = 0xffb35c;
const DOOR_LIGHT_INTENSITY = 1.4;
const DOOR_LIGHT_DISTANCE = 9;
const DOOR_LIGHT_POS = [0, 1.6, 3.5]; // out past the plinth, clear of the pillars

// ---------- Builders ----------

/** Build the palace fallback, put it in the 'palace' slot and light its doors. */
export function addPalace(scene) {
  const slot = makeSlot(
    'palace',
    makeHanok(),
    {
      width: PALACE_WIDTH,
      x: ANCHORS.palace.x,
      y: ANCHORS.palace.y,
      z: ANCHORS.palace.z,
      rotY: ANCHORS.palaceRotation,
    },
    scene,
  );

  const light = new THREE.PointLight(DOOR_LIGHT_COLOR, DOOR_LIGHT_INTENSITY * LIGHT_SCALE, DOOR_LIGHT_DISTANCE);
  light.position.set(...DOOR_LIGHT_POS);
  slot.group.add(light);

  return { slot, light };
}

/** The procedural palace hall, origin at the base of the lower plinth. */
export function makeHanok() {
  const group = new THREE.Group();
  group.name = 'hanok';

  const m = {
    stone: mat(palette.stone),
    stoneDark: mat(palette.stoneDark),
    red: mat(palette.lacquer),
    hanji: mat(palette.hanji),
    gold: mat(palette.gold, { metalness: 0.3, roughness: 0.5 }),
    glow: mat(palette.hanji, { emissive: palette.doorGlow, emissiveIntensity: DOOR_GLOW }),
    ridge: mat(palette.tile, { roughness: 0.7 }),
  };

  group.add(plinths(m));
  group.add(pillars(m));
  group.add(walls(m));
  group.add(doors(m));
  group.add(bands(m));

  const tileTexture = stripeTexture({
    base: '#3A3F4C',
    light: '#545B6C',
    dark: '#262A34',
    repeat: ROOF_TILE_REPEAT,
  });
  const roofTop = mat(0xffffff, { map: tileTexture, roughness: 0.75 });
  const roofUnder = mat(palette.jade, { side: THREE.BackSide });

  group.add(roof(LOWER_ROOF, roofTop, roofUnder));
  group.add(upperStorey(m));
  group.add(roof(UPPER_ROOF, roofTop, roofUnder));
  group.add(ridgeBeam(m));

  return group;
}

function box(size, material, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(x, y, z);
  return mesh;
}

function plinths(m) {
  const group = new THREE.Group();
  let y = 0;
  PLINTHS.forEach(([w, h, d], i) => {
    group.add(box([w, h, d], i === 0 ? m.stoneDark : m.stone, 0, y + h / 2, 0));
    y += h;
  });
  return group;
}

function pillars(m) {
  const group = new THREE.Group();
  const height = PILLAR_TOP - FLOOR_Y;
  const geometry = new THREE.CylinderGeometry(PILLAR_RADIUS, PILLAR_RADIUS * 1.08, height, 12);
  for (const z of [-PILLAR_Z, PILLAR_Z]) {
    for (const x of PILLAR_XS) {
      const pillar = new THREE.Mesh(geometry, m.red);
      pillar.position.set(x, FLOOR_Y + height / 2, z);
      group.add(pillar);
    }
  }
  return group;
}

function walls(m) {
  const group = new THREE.Group();
  const height = WALL_TOP - FLOOR_Y;
  const y = FLOOR_Y + height / 2;
  const width = PILLAR_XS.at(-1) - PILLAR_XS[0];
  group.add(box([width, height, 0.12], m.hanji, 0, y, BACK_WALL_Z));

  // Side walls close the hall between the back wall and the doors.
  const depth = DOOR_Z - BACK_WALL_Z;
  for (const x of [PILLAR_XS[0], PILLAR_XS.at(-1)]) {
    group.add(box([0.12, height, depth], m.hanji, x, y, BACK_WALL_Z + depth / 2));
  }
  // Hanji strip above the doors, up to the bands.
  group.add(box([width, WALL_TOP - DOOR_TOP, 0.1], m.hanji, 0, (DOOR_TOP + WALL_TOP) / 2, DOOR_Z));
  return group;
}

/** Four glowing lattice doors with thin red mullions, framed in red. */
function doors(m) {
  const group = new THREE.Group();
  const height = DOOR_TOP - DOOR_BOTTOM;
  const midY = (DOOR_BOTTOM + DOOR_TOP) / 2;
  const panelGeo = new THREE.BoxGeometry(DOOR_WIDTH, height, 0.05);
  const vertGeo = new THREE.BoxGeometry(MULLION, height, 0.03);
  const horizGeo = new THREE.BoxGeometry(DOOR_WIDTH, MULLION, 0.03);
  const frontZ = DOOR_Z + 0.04;

  for (let i = 0; i < PILLAR_XS.length - 1; i++) {
    const cx = (PILLAR_XS[i] + PILLAR_XS[i + 1]) / 2;

    const panel = new THREE.Mesh(panelGeo, m.glow);
    panel.position.set(cx, midY, DOOR_Z);
    group.add(panel);

    for (let c = 1; c <= LATTICE_COLUMNS; c++) {
      const mullion = new THREE.Mesh(vertGeo, m.red);
      mullion.position.set(cx - DOOR_WIDTH / 2 + (DOOR_WIDTH * c) / (LATTICE_COLUMNS + 1), midY, frontZ);
      group.add(mullion);
    }
    for (let r = 1; r <= LATTICE_ROWS; r++) {
      const mullion = new THREE.Mesh(horizGeo, m.red);
      mullion.position.set(cx, DOOR_BOTTOM + (height * r) / (LATTICE_ROWS + 1), frontZ);
      group.add(mullion);
    }
  }

  // Red frame: posts between doors, a sill and a lintel.
  const postGeo = new THREE.BoxGeometry(0.1, height + 0.1, 0.1);
  for (const x of PILLAR_XS) {
    const post = new THREE.Mesh(postGeo, m.red);
    post.position.set(x, midY, DOOR_Z);
    group.add(post);
  }
  const span = PILLAR_XS.at(-1) - PILLAR_XS[0] + 0.1;
  group.add(box([span, 0.08, 0.12], m.red, 0, DOOR_BOTTOM - 0.02, DOOR_Z));
  group.add(box([span, 0.08, 0.12], m.red, 0, DOOR_TOP + 0.02, DOOR_Z));
  return group;
}

/** A rectangle of four beams around the pillar ring at height `y`. */
function ring(height, thickness, material, y) {
  const group = new THREE.Group();
  const w = PILLAR_XS.at(-1) - PILLAR_XS[0] + thickness;
  const d = PILLAR_Z * 2 + thickness;
  for (const z of [-PILLAR_Z, PILLAR_Z]) group.add(box([w, height, thickness], material, 0, y, z));
  for (const x of [PILLAR_XS[0], PILLAR_XS.at(-1)]) group.add(box([thickness, height, d], material, x, y, 0));
  return group;
}

/** Jade band, thin red line, deeper jade band, then a row of gold brackets. */
function bands(m) {
  const group = new THREE.Group();
  let y = BAND_BOTTOM;
  for (const [height, color, thickness] of BANDS) {
    group.add(ring(height, thickness, mat(color), y + height / 2));
    y += height;
  }

  const bracketGeo = new THREE.BoxGeometry(BRACKET_SIZE, BRACKET_SIZE, BRACKET_SIZE);
  const span = PILLAR_XS.at(-1) - PILLAR_XS[0];
  const z = PILLAR_Z + 0.1;
  for (let i = 0; i < BRACKET_COUNT; i++) {
    const bracket = new THREE.Mesh(bracketGeo, m.gold);
    bracket.position.set(-span / 2 + (span * i) / (BRACKET_COUNT - 1), y + BRACKET_SIZE / 2, z);
    group.add(bracket);
  }
  return group;
}

/**
 * Curved hip-and-gable roof surface over a W × D footprint.
 * A grid over u, v in [-1, 1]; m is 0 on the ridge and 1 at the eave.
 * Height = concave slope + upswept corners + a small eave lip.
 */
export function makeRoof(W, D, H, lift) {
  const n = ROOF_SEGMENTS;
  const positions = [];
  const uvs = [];

  for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 - 1;
    for (let j = 0; j <= n; j++) {
      const v = (j / n) * 2 - 1;
      const du = Math.max(0, (Math.abs(u) - ROOF_RIDGE_HALF) / (1 - ROOF_RIDGE_HALF));
      const m = Math.max(Math.abs(v), du);
      const y =
        H * (1 - m) ** ROOF_SLOPE_POWER +
        lift * (Math.abs(u) * Math.abs(v)) ** ROOF_CORNER_POWER +
        lift * ROOF_LIP * m ** ROOF_LIP_POWER;
      positions.push((u * W) / 2, y, (v * D) / 2);
      uvs.push(i / n, j / n);
    }
  }

  // x grows with i and z with j, so (a, b, c) and (b, d, c) face up.
  const indices = [];
  const stride = n + 1;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Tiles on top, painted jade underneath: two meshes sharing one surface. */
function roof([W, D, H, lift, y], topMaterial, underMaterial) {
  const group = new THREE.Group();
  const geometry = makeRoof(W, D, H, lift);
  group.add(new THREE.Mesh(geometry, topMaterial));
  group.add(new THREE.Mesh(geometry, underMaterial));
  group.position.y = y;
  return group;
}

function upperStorey(m) {
  const group = new THREE.Group();
  const [w, h, d] = STOREY_SIZE;
  group.add(box([w, h, d], m.red, 0, STOREY_BOTTOM + h / 2, 0));

  const [ww, wh] = STOREY_WINDOW_SIZE;
  const paneGeo = new THREE.BoxGeometry(ww, wh, 0.04);
  const vertGeo = new THREE.BoxGeometry(MULLION, wh, 0.03);
  const horizGeo = new THREE.BoxGeometry(ww, MULLION, 0.03);
  const z = d / 2 + 0.02;
  for (const x of STOREY_WINDOW_XS) {
    const pane = new THREE.Mesh(paneGeo, m.glow);
    pane.position.set(x, STOREY_WINDOW_Y, z);
    group.add(pane);
    const vert = new THREE.Mesh(vertGeo, m.red);
    vert.position.set(x, STOREY_WINDOW_Y, z + 0.03);
    const horiz = new THREE.Mesh(horizGeo, m.red);
    horiz.position.set(x, STOREY_WINDOW_Y, z + 0.03);
    group.add(vert, horiz);
  }
  return group;
}

/** Dark ridge beam along the top of the upper roof, with raised, tilted end blocks. */
function ridgeBeam(m) {
  const group = new THREE.Group();
  const [, , H, , y] = UPPER_ROOF;
  const top = y + H;
  const [bw, bh, bd] = RIDGE_BEAM_SIZE;
  group.add(box([bw, bh, bd], m.ridge, 0, top + bh / 2 - 0.04, 0));

  const [ew, eh, ed] = RIDGE_END_SIZE;
  for (const side of [-1, 1]) {
    const end = box([ew, eh, ed], m.ridge, side * (bw / 2), top + eh / 2 + 0.02, 0);
    end.rotation.z = -side * RIDGE_END_TILT; // tops lean outward
    group.add(end);
  }
  return group;
}
