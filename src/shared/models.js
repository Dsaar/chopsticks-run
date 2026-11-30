// Model slots. Every prop sits in a named Group that holds a procedural
// fallback built in code. In Stage 12 a .glb can replace the fallback inside
// the same Group, fitted to the recorded `place`, without the rest of the
// scene noticing. Lights and other extras belong on `slot.group`, not on the
// fallback, so they survive the swap.

import * as THREE from 'three';

const slots = new Map();

/**
 * Wrap `fallback` in a slot Group placed per `place` and add it to `parent`.
 * @param {string} name  unique slot name, e.g. 'palace' or 'lantern-2'
 * @param {THREE.Object3D} fallback  the procedural stand-in
 * @param {{ width?: number, height?: number, x: number, y: number, z: number, rotY?: number }} place
 *   where the slot sits, plus the target width OR height a model is scaled to fit
 * @param {THREE.Object3D} parent  usually the scene
 * @returns {{ group: THREE.Group, fallback: THREE.Object3D, place: object }}
 */
export function makeSlot(name, fallback, place, parent) {
  if (slots.has(name)) throw new Error(`Model slot "${name}" already exists`);

  const group = new THREE.Group();
  group.name = `slot:${name}`;
  group.position.set(place.x, place.y, place.z);
  group.rotation.y = place.rotY ?? 0;
  group.add(fallback);
  parent.add(group);

  const slot = { group, fallback, place: Object.freeze({ ...place }) };
  slots.set(name, slot);
  return slot;
}

/** The slot registered under `name`, or undefined. */
export function getSlot(name) {
  return slots.get(name);
}

/** All slots as [name, slot] pairs, in creation order. */
export function listSlots() {
  return [...slots.entries()];
}
