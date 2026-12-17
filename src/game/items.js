// Items: item data (names, facts), the shuffled deck, procedural meshes and
// the falling motion. Grabbing and bowl physics arrive in Stage 8.

import * as THREE from 'three';
import { VIEW_H, getViewW } from './world.js';

// ── Deck ────────────────────────────────────────────────────────────────
/** Which item ids each kind can serve. */
export const KINDS = Object.freeze({
  standard: ['nigiri', 'tamago', 'gyoza'],
  heavy: ['stone_tofu'],
  slippery: ['cherry_tomato'],
});
const DECK_COUNTS = Object.freeze({ standard: 7, heavy: 4, slippery: 4 });
/** Dishes per round: the food in the deck. */
export const DECK_SIZE = Object.values(DECK_COUNTS).reduce((a, b) => a + b, 0);

// ── Spawning ────────────────────────────────────────────────────────────
export const FIRST_SPAWN_DELAY = 1.2; // seconds after the round starts
const SPAWN_INTERVAL_START = 2.0; // seconds between spawns at the start
const SPAWN_INTERVAL_STEP = 0.05; // shaved off per item already spawned
const SPAWN_INTERVAL_MIN = 1.25;
const SPAWN_Z = 2.6; // in front of the bowl
const SPAWN_ABOVE = 0.2; // gap between the top edge and the item's bottom
const SIDE_MARGIN_MAX = 1.3; // distance kept from the left and right edges
const SIDE_MARGIN_EDGE = 0.6; // on narrow screens: half-width minus this

// ── Falling ─────────────────────────────────────────────────────────────
const FALL_SPEED_BASE = 1.4; // world units per second
const FALL_SPEED_RAMP = 0.08; // added per item already spawned
const SWAY_FREQ = 1.6; // radians per second
const SWAY_AMP = 0.35; // world units per second of sideways drift
const SPIN_MAX = 1.4; // radians per second, each axis
const MISS_BELOW = 0.5; // how far past the bottom edge an item counts as missed

// ── Data ────────────────────────────────────────────────────────────────
const DATA_URL = `${import.meta.env.BASE_URL}food_facts.json`;

// Same content as public/food_facts.json, used until (or if) the fetch fails.
// Keep the two in step when editing facts.
const FALLBACK_DATA = Object.freeze({
  license: 'Fact text paraphrased from Wikipedia (CC BY-SA 4.0)',
  items: [
    {
      id: 'nigiri',
      name: 'Salmon Nigiri',
      category: 'food',
      fact: "Nigiri started out as quick street-stall food in 19th-century Edo, today's Tokyo. Raw salmon on top is a much newer idea: it only caught on in Japan after Norwegian fish exporters promoted it there in the 1980s.",
      source: 'https://en.wikipedia.org/wiki/Sushi',
    },
    {
      id: 'tamago',
      name: 'Tamago',
      category: 'food',
      fact: 'Tamago is a rolled omelette built from many thin layers of egg, each one cooked and rolled up in turn in a special rectangular pan. Many cooks sweeten it with sugar or mirin.',
      source: 'https://en.wikipedia.org/wiki/Tamagoyaki',
    },
    {
      id: 'gyoza',
      name: 'Gyoza',
      category: 'food',
      fact: "Gyoza are Japan's take on Chinese jiaozi. They spread across Japan after the Second World War, brought home by people returning from northeast China, and are usually pan-fried until one side is crisp.",
      source: 'https://en.wikipedia.org/wiki/Jiaozi',
    },
    {
      id: 'stone_tofu',
      name: 'Stone Tofu',
      category: 'food',
      fact: 'Tofu is made a lot like cheese: soy milk is curdled, then the curds are pressed into solid blocks. Legend credits its invention to a Chinese prince, Liu An, more than 2,000 years ago.',
      source: 'https://en.wikipedia.org/wiki/Tofu',
    },
    {
      id: 'cherry_tomato',
      name: 'Cherry Tomato',
      category: 'food',
      fact: 'Cherry tomatoes are thought to be a natural cross between pea-sized wild currant tomatoes and the bigger tomatoes grown in gardens.',
      source: 'https://en.wikipedia.org/wiki/Cherry_tomato',
    },
    {
      id: 'rubber_duck',
      name: 'Rubber Duck',
      category: 'hazard',
      looksLike: 'tamago',
      fact: 'In 1992 a shipping container of almost 29,000 plastic bath toys, ducks included, fell into the Pacific. Oceanographers used the places where they washed up to study ocean currents.',
      source: 'https://en.wikipedia.org/wiki/Friendly_Floatees',
      deathLine: 'Fowl play! Your omelette just quacked back.',
    },
    {
      id: 'soap_bar',
      name: 'Bar of Soap',
      category: 'hazard',
      looksLike: 'stone_tofu',
      fact: 'Each soap molecule has one end that clings to water and one that clings to grease, so it can grab oil and carry it away in the rinse.',
      source: 'https://en.wikipedia.org/wiki/Soap',
      deathLine: 'That tofu was soap. Dinner is all washed up.',
    },
    {
      id: 'golf_ball',
      name: 'Golf Ball',
      category: 'hazard',
      looksLike: 'nigiri',
      fact: 'The dimples on a golf ball keep a thin layer of air hugging its surface for longer, which cuts drag and lets it fly much farther than a smooth ball.',
      source: 'https://en.wikipedia.org/wiki/Golf_ball',
      deathLine: 'Fore-get dinner. That sushi was a golf ball.',
    },
    {
      id: 'marble',
      name: 'Glass Marble',
      category: 'hazard',
      looksLike: 'cherry_tomato',
      fact: 'Glass marbles became cheap and common after a German glassblower invented a tool called marble scissors in 1846, which made shaping them much quicker.',
      source: 'https://en.wikipedia.org/wiki/Marble_(toy)',
      deathLine: 'Lost your marbles? You just served one.',
    },
    {
      id: 'aa_battery',
      name: 'AA Battery',
      category: 'hazard',
      looksLike: null,
      fact: 'The AA cell has been around since 1907, but it only got its official "AA" name when American standards bodies labelled battery sizes in 1947.',
      source: 'https://en.wikipedia.org/wiki/AA_battery',
      deathLine: 'Shocking choice. Battery is not a flavour.',
    },
    {
      id: 'sock',
      name: 'Sock',
      category: 'hazard',
      looksLike: null,
      fact: 'Some of the oldest socks that survive come from Egypt, made around 300 to 500 AD. They have a split between the big toe and the rest, so they could be worn with sandals.',
      source: 'https://en.wikipedia.org/wiki/Sock',
      deathLine: "Something's afoot in the soup, and it smells like laundry.",
    },
    {
      id: 'light_bulb',
      name: 'Light Bulb',
      category: 'hazard',
      looksLike: null,
      fact: 'A dim bulb in a fire station in Livermore, California, has been glowing almost nonstop since 1901. Locals call it the Centennial Light.',
      source: 'https://en.wikipedia.org/wiki/Centennial_Light',
      deathLine: 'Not your brightest dinner idea.',
    },
    {
      id: 'clothespin',
      name: 'Clothespin',
      category: 'hazard',
      looksLike: null,
      fact: 'The spring-hinged clothespin was patented in 1853 by David M. Smith, an inventor from Vermont.',
      source: 'https://en.wikipedia.org/wiki/Clothespin',
      deathLine: "Pinch the food, not the laundry. Dinner's been hung out to dry.",
    },
  ],
});

let itemData = FALLBACK_DATA;
let itemsById = indexItems(FALLBACK_DATA.items);

function indexItems(items) {
  return new Map(items.map((item) => [item.id, item]));
}

/**
 * Fetch public/food_facts.json and use it in place of the built-in copy.
 * Never rejects: on any failure the fallback stays in use.
 */
export async function loadItemData() {
  try {
    const res = await fetch(DATA_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (!Array.isArray(json?.items) || !json.items.every((i) => i && typeof i.id === 'string')) {
      throw new Error('unexpected shape');
    }
    itemData = json;
    itemsById = indexItems(json.items);
  } catch (err) {
    console.warn('Could not load food_facts.json, using the built-in copy.', err);
  }
  return itemData;
}

/** Name, category, fact, source (and for hazards looksLike, deathLine) for an id. */
export function getItemInfo(id) {
  return itemsById.get(id) ?? FALLBACK_DATA.items.find((item) => item.id === id) ?? null;
}

// ── Deck building ───────────────────────────────────────────────────────

/** In-place Fisher-Yates shuffle. */
function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

/**
 * A shuffled array of kinds: 7 standard, 4 heavy, 4 slippery.
 * Serve with deck.pop(). TODO(Stage 9): mix in hazards.
 * @returns {Array<keyof typeof KINDS>}
 */
export function buildDeck() {
  const deck = [];
  for (const [kind, count] of Object.entries(DECK_COUNTS)) {
    for (let i = 0; i < count; i++) deck.push(kind);
  }
  return shuffle(deck);
}

/** Seconds to wait after the item numbered `spawned` (1-based) before the next. */
export function spawnInterval(spawned) {
  return Math.max(SPAWN_INTERVAL_MIN, SPAWN_INTERVAL_START - spawned * SPAWN_INTERVAL_STEP);
}

// ── Meshes ──────────────────────────────────────────────────────────────
// Primitive stand-ins until Stage 12's models. Each builder returns the
// object and its hit radius r. Geometries and materials are per item, so
// removeItem() can dispose them.

function material(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...opts });
}

const MESH_BUILDERS = {
  nigiri() {
    const r = 0.42;
    const group = new THREE.Group();
    group.add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), material(0xf6f0e0, { roughness: 0.85 })));
    const salmon = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.13, 0.42),
      material(0xf2875a, { roughness: 0.45 }),
    );
    salmon.position.y = r - 0.02;
    group.add(salmon);
    return { mesh: group, r };
  },

  tamago() {
    const group = new THREE.Group();
    group.add(new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.45, 0.5), material(0xf6c945, { roughness: 0.55 })));
    // Nori belt.
    group.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.47, 0.52), material(0x1f2a1d, { roughness: 0.7 })));
    return { mesh: group, r: 0.45 };
  },

  gyoza() {
    // A puffed half-disc: the top half of a squashed sphere plus a flat base.
    const r = 0.45;
    const group = new THREE.Group();
    const skin = material(0xf2e3c2, { roughness: 0.7, side: THREE.DoubleSide });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), skin);
    dome.scale.set(1, 0.85, 0.5);
    group.add(dome);
    const base = new THREE.Mesh(new THREE.CircleGeometry(r, 28), material(0xc99a5b, { roughness: 0.75 }));
    base.rotation.x = Math.PI / 2;
    base.scale.set(1, 0.5, 1);
    group.add(base);
    // Centre the half-disc on the group origin.
    for (const child of group.children) child.position.y -= r * 0.4;
    return { mesh: group, r };
  },

  stone_tofu() {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.85, 0.85),
      material(0x9b9a95, { roughness: 0.45, metalness: 0.35 }),
    );
    return { mesh, r: 0.5 };
  },

  cherry_tomato() {
    const r = 0.4;
    const group = new THREE.Group();
    group.add(new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), material(0xe5392f, { roughness: 0.12 })));
    const calyx = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.08, 5), material(0x3f8a3a, { roughness: 0.6 }));
    calyx.position.y = r - 0.01;
    group.add(calyx);
    return { mesh: group, r };
  },
};

/**
 * A procedural stand-in for an item.
 * @param {string} id
 * @returns {{ mesh: THREE.Object3D, r: number }}
 */
export function buildMesh(id) {
  const build = MESH_BUILDERS[id];
  if (!build) throw new Error(`No mesh for item "${id}"`);
  const result = build();
  result.mesh.name = id;
  return result;
}

// ── Spawning and motion ─────────────────────────────────────────────────

/**
 * @typedef {object} Item
 * @property {THREE.Object3D} mesh
 * @property {keyof typeof KINDS} kind
 * @property {string} id
 * @property {number} r       hit radius
 * @property {'falling'} mode  more modes arrive in Stage 8
 * @property {number} vx
 * @property {number} vy
 * @property {number} spinX
 * @property {number} spinY
 * @property {number} sway    phase offset for the sideways drift
 * @property {boolean} wasHeld
 */

const randRange = (min, max) => min + Math.random() * (max - min);

/**
 * Create an item of `kind` just above the top edge and add it to the scene.
 * @param {THREE.Scene} scene
 * @param {keyof typeof KINDS} kind
 * @param {number} spawned  items spawned before this one (drives the speed ramp)
 * @returns {Item}
 */
export function spawnItem(scene, kind, spawned) {
  const ids = KINDS[kind];
  const id = ids[Math.floor(Math.random() * ids.length)];
  const { mesh, r } = buildMesh(id);

  const viewW = getViewW();
  const margin = Math.min(SIDE_MARGIN_MAX, viewW / 2 - SIDE_MARGIN_EDGE);
  const halfRange = Math.max(0, viewW / 2 - margin);
  mesh.position.set(randRange(-halfRange, halfRange), VIEW_H / 2 + r + SPAWN_ABOVE, SPAWN_Z);
  mesh.rotation.set(randRange(0, Math.PI * 2), randRange(0, Math.PI * 2), randRange(0, Math.PI * 2));
  scene.add(mesh);

  return {
    mesh,
    kind,
    id,
    r,
    mode: 'falling',
    vx: 0,
    vy: -(FALL_SPEED_BASE + spawned * FALL_SPEED_RAMP),
    spinX: randRange(-SPIN_MAX, SPIN_MAX),
    spinY: randRange(-SPIN_MAX, SPIN_MAX),
    sway: randRange(0, Math.PI * 2),
    wasHeld: false,
  };
}

/** Advance a falling item by dt. `elapsed` is the round time in seconds. */
export function stepFalling(item, dt, elapsed) {
  const p = item.mesh.position;
  p.y += item.vy * dt;
  p.x += Math.sin(elapsed * SWAY_FREQ + item.sway) * SWAY_AMP * dt;
  item.mesh.rotation.x += item.spinX * dt;
  item.mesh.rotation.y += item.spinY * dt;
}

/** True once the item has dropped fully out of view. */
export function isMissed(item) {
  return item.mesh.position.y < -VIEW_H / 2 - item.r - MISS_BELOW;
}

/** Take an item out of the scene and free its GPU resources. */
export function removeItem(scene, item) {
  scene.remove(item.mesh);
  disposeObject(item.mesh);
}

/** Dispose geometries and materials under `root`, skipping shared model resources. */
function disposeObject(root) {
  root.traverse((obj) => {
    if (!obj.isMesh || obj.userData.shared || root.userData.shared) return;
    obj.geometry?.dispose();
    const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of materials) m?.dispose();
  });
}
