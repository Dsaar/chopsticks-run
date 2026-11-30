// Red arched bridge over the lake, off to the right of the palace.
// Local origin is the middle of the arch's baseline; the span runs along x.

import * as THREE from 'three';
import { palette, mat } from '../../shared/palette.js';
import { makeSlot } from '../../shared/models.js';

// ---------- Tunables ----------

const BRIDGE_PLACE = { x: 13, y: -7.2, z: 1, rotY: -0.35 };
const SPAN = 14;
const RISE = 1.7;
const DECK_WIDTH = 2.0;

const PLANK_COUNT = 46;
const PLANK_SIZE = [0.27, 0.08, DECK_WIDTH]; // along the arch, thickness, across

const RAIL_HEIGHTS = [0.9, 0.45]; // high and low rails above the deck
const RAIL_RADIUS = 0.05;
const RAIL_SEGMENTS = 64;
const RAIL_INSET = 0.08; // rails sit just inside the deck edge

const POSTS_PER_SIDE = 11;
const POST_RADIUS = 0.055;
const POST_HEIGHT = 1.0;
const CAP_RADIUS = 0.09;

const PIER_TS = [0.25, 0.5, 0.75]; // along the arch
const PIER_SIZE = [0.8, 2.4]; // width along the span, depth across
const PIER_BOTTOM = -1.5;

// ---------- Builders ----------

export function addBridge(scene) {
  return makeSlot('bridge', makeBridge(), { width: SPAN, ...BRIDGE_PLACE }, scene);
}

export function makeBridge() {
  const group = new THREE.Group();
  group.name = 'bridge';

  const arch = archCurve(0);
  const red = mat(palette.lacquer);

  group.add(planks(arch));
  group.add(railings(red));
  group.add(posts(arch, red));
  group.add(piers(arch));
  return group;
}

/** The deck's centre line, offset `z` across and `dy` up. */
function archCurve(z, dy = 0) {
  const h = SPAN / 2;
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(-h, dy, z),
    new THREE.Vector3(-h / 2, RISE * 0.78 + dy, z),
    new THREE.Vector3(0, RISE + dy, z),
    new THREE.Vector3(h / 2, RISE * 0.78 + dy, z),
    new THREE.Vector3(h, dy, z),
  ]);
}

function planks(arch) {
  const group = new THREE.Group();
  const geometry = new THREE.BoxGeometry(...PLANK_SIZE);
  const material = mat(palette.wood);
  for (let i = 0; i < PLANK_COUNT; i++) {
    const t = (i + 0.5) / PLANK_COUNT;
    const plank = new THREE.Mesh(geometry, material);
    plank.position.copy(arch.getPointAt(t));
    const tangent = arch.getTangentAt(t);
    plank.rotation.z = Math.atan2(tangent.y, tangent.x);
    group.add(plank);
  }
  return group;
}

function railings(material) {
  const group = new THREE.Group();
  const z = DECK_WIDTH / 2 - RAIL_INSET;
  for (const side of [-1, 1]) {
    for (const height of RAIL_HEIGHTS) {
      const curve = archCurve(side * z, height);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, RAIL_SEGMENTS, RAIL_RADIUS, 6), material));
    }
  }
  return group;
}

function posts(arch, material) {
  const group = new THREE.Group();
  const postGeo = new THREE.CylinderGeometry(POST_RADIUS, POST_RADIUS, POST_HEIGHT, 8);
  const capGeo = new THREE.SphereGeometry(CAP_RADIUS, 12, 8);
  const capMat = mat(palette.gold, { metalness: 0.5, roughness: 0.45 });
  const z = DECK_WIDTH / 2 - RAIL_INSET;

  for (let i = 0; i < POSTS_PER_SIDE; i++) {
    const p = arch.getPointAt(i / (POSTS_PER_SIDE - 1));
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(postGeo, material);
      post.position.set(p.x, p.y + POST_HEIGHT / 2, side * z);
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.set(p.x, p.y + POST_HEIGHT + CAP_RADIUS * 0.6, side * z);
      group.add(post, cap);
    }
  }
  return group;
}

function piers(arch) {
  const group = new THREE.Group();
  const material = mat(palette.stone, { flatShading: true });
  for (const t of PIER_TS) {
    const p = arch.getPointAt(t);
    const height = p.y - PIER_BOTTOM;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(PIER_SIZE[0], height, PIER_SIZE[1]), material);
    pier.position.set(p.x, PIER_BOTTOM + height / 2 - PLANK_SIZE[1], 0);
    group.add(pier);
  }
  return group;
}
