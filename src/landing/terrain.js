// Landing terrain: layered mountain ridges, a still lake, low-poly cliffs,
// a stone terrace for the palace and a stair run down to the bowl ledge.

import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { palette, mat } from '../shared/palette.js';

// ---------- Tunables ----------

const RIDGE_X_MIN = -90;
const RIDGE_X_MAX = 90;
const RIDGE_STEPS = 120;
const RIDGE_BOTTOM = -14; // well below the water line so no gap shows

// Snow-capped far range: a vertex-coloured grid so the snow follows height.
const SNOW_ROWS = 10;
const SNOW_BASE_COLOR = 0x9c7aa8;
const SNOW_PEAK_COLOR = 0xf3e4ee;
const SNOW_LINE = 0.45; // snow starts this far (0..1) from the base to the highest peak

const WATER_Y = -6.6;
// Big enough that the far edge sits past the fog's far distance and vanishes.
const WATER_SIZE = [600, 400];
const WATER_COLOR = 0xb9a0c8;

const ROCK_JITTER = 0.18;
const ROCK_SEED = 20240611; // fixed so the cliffs look the same on every visit
const ROCK_COLORS = [0x4a3d57, 0x5a4a66, 0x3e3349, 0x4c6146];

const TERRACE_SIZE = [9.5, 0.5, 6.2];
const TERRACE_POS = new THREE.Vector3(-6.6, 0.3, -2.4);
const TERRACE_ROT = 0.38;

const STAIR_COUNT = 9;
const STAIR_SIZE = [1.5, 0.34, 0.55];
const STAIR_TOP = new THREE.Vector3(-3.9, 0.35, 0.3);
const STAIR_BOTTOM = new THREE.Vector3(-1.6, -2.3, 3.6);
const STAIR_ROT = -0.62;

// ---------- Anchors for props (Stage 3) ----------

export const ANCHORS = Object.freeze({
  /** Centre of the terrace top, where the palace stands. */
  palace: new THREE.Vector3(TERRACE_POS.x, TERRACE_POS.y + TERRACE_SIZE[1] / 2, TERRACE_POS.z),
  palaceRotation: TERRACE_ROT,
  /** Front-centre ledge where the bowl sits. */
  bowl: new THREE.Vector3(0.3, -2.25, 8.7),
  stairTop: STAIR_TOP.clone(),
  stairBottom: STAIR_BOTTOM.clone(),
  stairRotation: STAIR_ROT,
});

// ---------- Builders ----------

/**
 * Add all terrain to `scene`.
 * @returns {{ group: THREE.Group, farRidges: THREE.Mesh[] }}
 *   farRidges are the two most distant ranges (the snow-capped one first), so
 *   a later stage can hide them, e.g. behind a painted backdrop in Stage 12.
 */
export function buildTerrain(scene) {
  const group = new THREE.Group();
  group.name = 'terrain';

  const farthest = snowRidge(-60, -2, 9, 1.3, 14);
  const middle = ridge(-42, -3, 6, 0x9a729f, 4.1, 4);
  const near = ridge(-26, -4.5, 3.5, 0x6f4f78, 7.7, 0);
  group.add(farthest, middle, near);

  group.add(water());
  group.add(cliffs());
  group.add(terrace());
  group.add(stairs());

  scene.add(group);
  return { group, farRidges: [farthest, middle] };
}

/** Height of a ridge's top edge at `x`. */
function ridgeTop(x, base, height, seed, peaks) {
  const n =
    Math.sin(x * 0.07 + seed) * 0.5 +
    Math.sin(x * 0.17 + seed * 2.1) * 0.3 +
    Math.sin(x * 0.41 + seed * 3.7) * 0.12;
  const peak = Math.max(0, Math.sin(x * 0.045 + seed * 0.7)) ** 3 * peaks;
  return base + height * (0.55 + n * 0.5) + peak;
}

const ridgeX = (i) => THREE.MathUtils.lerp(RIDGE_X_MIN, RIDGE_X_MAX, i / RIDGE_STEPS);

/** A flat mountain silhouette at depth `z`. */
export function ridge(z, base, height, color, seed, peaks = 0) {
  const shape = new THREE.Shape();
  shape.moveTo(RIDGE_X_MIN, RIDGE_BOTTOM);

  for (let i = 0; i <= RIDGE_STEPS; i++) {
    const x = ridgeX(i);
    shape.lineTo(x, ridgeTop(x, base, height, seed, peaks));
  }

  shape.lineTo(RIDGE_X_MAX, RIDGE_BOTTOM);
  shape.closePath();

  const mesh = new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    new THREE.MeshBasicMaterial({ color, fog: true }),
  );
  mesh.position.z = z;
  mesh.name = `ridge-${z}`;
  return mesh;
}

/**
 * A ridge whose colour blends from lavender at the base to snow near the
 * highest peaks. Built as a grid (columns × rows) rather than a Shape so
 * there are vertices partway up each column for the snow line to sit on.
 */
export function snowRidge(z, base, height, seed, peaks) {
  const tops = [];
  for (let i = 0; i <= RIDGE_STEPS; i++) tops.push(ridgeTop(ridgeX(i), base, height, seed, peaks));
  const highest = Math.max(...tops);
  const snowFrom = THREE.MathUtils.lerp(base, highest, SNOW_LINE);

  const baseColor = new THREE.Color(SNOW_BASE_COLOR);
  const peakColor = new THREE.Color(SNOW_PEAK_COLOR);
  const c = new THREE.Color();

  const positions = [];
  const colors = [];
  for (let i = 0; i <= RIDGE_STEPS; i++) {
    for (let r = 0; r <= SNOW_ROWS; r++) {
      // Rows bunch up toward the top edge, where the snow line needs detail.
      const v = 1 - (1 - r / SNOW_ROWS) ** 2;
      const y = THREE.MathUtils.lerp(RIDGE_BOTTOM, tops[i], v);
      positions.push(ridgeX(i), y, 0);
      c.lerpColors(baseColor, peakColor, THREE.MathUtils.smoothstep(y, snowFrom, highest));
      colors.push(c.r, c.g, c.b);
    }
  }

  const indices = [];
  const stride = SNOW_ROWS + 1;
  for (let i = 0; i < RIDGE_STEPS; i++) {
    for (let r = 0; r < SNOW_ROWS; r++) {
      const a = i * stride + r;
      const b = a + stride;
      indices.push(a, b, a + 1, b, b + 1, a + 1); // counter-clockwise, facing +z
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);

  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ vertexColors: true, fog: true }),
  );
  mesh.position.z = z;
  mesh.name = `snow-ridge-${z}`;
  return mesh;
}

function water() {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(...WATER_SIZE),
    mat(WATER_COLOR, { roughness: 0.7, metalness: 0 }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = WATER_Y;
  mesh.name = 'water';
  return mesh;
}

// Rocks share one material per colour.
const rockMaterials = new Map();
function rockMaterial(color) {
  if (!rockMaterials.has(color)) rockMaterials.set(color, mat(color, { flatShading: true }));
  return rockMaterials.get(color);
}

/** A lumpy low-poly boulder. `rand` is a 0..1 generator. */
export function rock(x, y, z, sx, sy, sz, color, rand = Math.random) {
  // Icosahedron comes non-indexed; weld it first so jittered faces stay joined.
  const base = new THREE.IcosahedronGeometry(1, 1);
  base.deleteAttribute('normal');
  base.deleteAttribute('uv');
  const geometry = mergeVertices(base);
  base.dispose();

  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const s = 1 + (rand() * 2 - 1) * ROCK_JITTER;
    pos.setXYZ(i, pos.getX(i) * s, pos.getY(i) * s, pos.getZ(i) * s);
  }
  geometry.computeVertexNormals();

  const mesh = new THREE.Mesh(geometry, rockMaterial(color));
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.rotation.y = rand() * Math.PI * 2;
  return mesh;
}

// [x, y, z, sx, sy, sz]
const ROCK_LAYOUT = [
  // Upper cliff on the left, under the palace terrace (tops near y ≈ 0).
  [-7.4, -2.3, -3.0, 6.0, 2.5, 4.6],
  [-4.0, -2.6, -1.0, 3.4, 2.6, 3.2],
  [-10.8, -2.8, -0.6, 4.2, 3.0, 3.8],
  [-12.6, -1.8, -5.6, 4.6, 3.4, 4.0],
  [-6.6, -4.9, 1.4, 5.0, 2.4, 3.6],
  // Mid-slope carrying the stairs down.
  [-2.6, -4.0, 2.6, 2.8, 2.0, 2.6],
  [-1.4, -3.7, 5.0, 2.6, 1.5, 2.4],
  // Lower ledge, front-centre, for the bowl (top near y ≈ -2.3).
  [0.4, -3.75, 8.5, 3.2, 1.4, 2.6],
  [2.7, -4.7, 7.0, 2.4, 1.6, 2.2],
  [-2.2, -5.2, 8.8, 2.8, 1.8, 2.4],
  [1.6, -5.7, 10.4, 2.6, 1.4, 2.0],
];

function cliffs() {
  const group = new THREE.Group();
  group.name = 'cliffs';
  const rand = mulberry32(ROCK_SEED);
  ROCK_LAYOUT.forEach(([x, y, z, sx, sy, sz], i) => {
    group.add(rock(x, y, z, sx, sy, sz, ROCK_COLORS[i % ROCK_COLORS.length], rand));
  });
  return group;
}

function terrace() {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...TERRACE_SIZE), mat(palette.stone));
  mesh.position.copy(TERRACE_POS);
  mesh.rotation.y = TERRACE_ROT;
  mesh.name = 'terrace';
  return mesh;
}

function stairs() {
  const group = new THREE.Group();
  group.name = 'stairs';
  const geometry = new THREE.BoxGeometry(...STAIR_SIZE);
  const material = mat(palette.stoneDark);
  for (let i = 0; i < STAIR_COUNT; i++) {
    const step = new THREE.Mesh(geometry, material);
    step.position.lerpVectors(STAIR_TOP, STAIR_BOTTOM, i / (STAIR_COUNT - 1));
    step.rotation.y = STAIR_ROT;
    group.add(step);
  }
  return group;
}

/** Tiny seeded PRNG returning 0..1. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
