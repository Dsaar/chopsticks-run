// Small canvas-generated textures shared by both pages.

import * as THREE from 'three';

const GRADIENT_WIDTH = 2;
const GRADIENT_HEIGHT = 1024;
const GRADIENT_NOISE = 1.5; // ± per channel, out of 255, to break up banding

const SOFT_SPRITE_SIZE = 128;

/**
 * Vertical gradient texture, top to bottom, with faint noise against banding.
 * @param {Array<[number, string]>} stops  [offset 0..1, CSS colour] pairs
 * @param {object} [opts]
 * @param {number} [opts.noise]  noise amplitude in 0..255 units (0 = none)
 * @returns {THREE.CanvasTexture} an sRGB texture
 */
export function gradientTexture(stops, { noise = GRADIENT_NOISE } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = GRADIENT_WIDTH;
  canvas.height = GRADIENT_HEIGHT;

  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, GRADIENT_HEIGHT);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, GRADIENT_WIDTH, GRADIENT_HEIGHT);

  if (noise > 0) {
    const image = ctx.getImageData(0, 0, GRADIENT_WIDTH, GRADIENT_HEIGHT);
    const px = image.data;
    for (let i = 0; i < px.length; i += 4) {
      const n = (Math.random() * 2 - 1) * noise;
      px[i] += n; // Uint8ClampedArray rounds and clamps for us
      px[i + 1] += n;
      px[i + 2] += n;
    }
    ctx.putImageData(image, 0, 0);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

let softSprite = null;

/**
 * A white radial blob that fades smoothly to transparent at the edge.
 * Shared and cached: tint it with the material colour, never dispose it per use.
 */
export function softSpriteTexture() {
  if (softSprite) return softSprite;

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SOFT_SPRITE_SIZE;
  const ctx = canvas.getContext('2d');
  const r = SOFT_SPRITE_SIZE / 2;
  const gradient = ctx.createRadialGradient(r, r, 0, r, r, r);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.35, 'rgba(255,255,255,0.75)');
  gradient.addColorStop(0.7, 'rgba(255,255,255,0.22)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, SOFT_SPRITE_SIZE, SOFT_SPRITE_SIZE);

  softSprite = new THREE.CanvasTexture(canvas);
  softSprite.colorSpace = THREE.SRGBColorSpace;
  return softSprite;
}
