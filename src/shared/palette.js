// Dancheong palette as hex numbers for three.js materials.
// The UI colours mirror src/styles/tokens.css; the rest are scene-only tones.

import * as THREE from 'three';

export const palette = Object.freeze({
  plum: 0x2e1f3b,
  jade: 0x2f7d6b,
  jadeDeep: 0x1f5a4e,
  lacquer: 0xb8322a,
  gold: 0xe2b04a,
  hanji: 0xf3e6c4,
  tile: 0x3a3f4c,
  stone: 0x8d8295,
  stoneDark: 0x5e5168,
  celadon: 0x86bfa4,
  blossom: 0xec8fae,
  bark: 0x3b2a2c,
  amber: 0xffb35c,
  doorGlow: 0xffb45a,
  lanternLight: 0xffae55,
  lanternBox: 0xffe0a8,
  lanternGlow: 0xffa640,
  wood: 0x6e4b35,
  broth: 0x5a2f1d,
  steel: 0xc9c6d2,
});

const DEFAULT_ROUGHNESS = 0.82;
const DEFAULT_METALNESS = 0.02;

/** A matte MeshStandardMaterial in the given colour. `opts` overrides any default. */
export function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: DEFAULT_ROUGHNESS,
    metalness: DEFAULT_METALNESS,
    ...opts,
  });
}
