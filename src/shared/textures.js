// Small canvas-generated textures shared by both pages.

import * as THREE from 'three';

const GRADIENT_WIDTH = 2;
const GRADIENT_HEIGHT = 1024;
const GRADIENT_NOISE = 1.5; // ± per channel, out of 255, to break up banding

const SOFT_SPRITE_SIZE = 128;
const PETAL_SIZE = 64;
const PETAL_ROTATION = 0.6; // radians
const PETAL_CENTER = '#FFF1F5';
const PETAL_EDGE = '#F29BB6';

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

let whiteSoftSprite = null;

/**
 * A white radial blob that fades smoothly to transparent at the edge.
 * Shared and cached: tint it with the material colour, never dispose it per use.
 */
export function softSpriteTexture() {
  if (whiteSoftSprite) return whiteSoftSprite;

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

  whiteSoftSprite = new THREE.CanvasTexture(canvas);
  whiteSoftSprite.colorSpace = THREE.SRGBColorSpace;
  return whiteSoftSprite;
}

const softSpriteCache = new Map();

/**
 * A radial blob that runs from `color` in the middle to fully transparent at
 * the edge. Cached per colour, so treat the result as shared: never dispose it.
 * @param {string} color  any CSS colour, alpha included (e.g. 'rgba(246,228,240,0.9)')
 * @returns {THREE.CanvasTexture} an sRGB texture
 */
export function softSprite(color) {
  const cached = softSpriteCache.get(color);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SOFT_SPRITE_SIZE;
  const ctx = canvas.getContext('2d');
  const r = SOFT_SPRITE_SIZE / 2;
  const gradient = ctx.createRadialGradient(r, r, 0, r, r, r);
  gradient.addColorStop(0, color);
  // Fade to the same colour at zero alpha so the edge never greys out.
  gradient.addColorStop(1, transparentOf(ctx, color));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, SOFT_SPRITE_SIZE, SOFT_SPRITE_SIZE);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  softSpriteCache.set(color, texture);
  return texture;
}

/** `color` with its alpha set to 0, as an rgba() string. Paints one pixel to read the RGB back. */
function transparentOf(ctx, color) {
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = color;
  ctx.globalAlpha = 1;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  ctx.clearRect(0, 0, 1, 1);
  // getImageData un-premultiplies, which is lossy at low alpha; fall back to white.
  return a > 0 ? `rgba(${r},${g},${b},0)` : 'rgba(255,255,255,0)';
}

let petal = null;

/**
 * A small pink petal: a tilted ellipse shading from pale blush in the middle
 * to blossom pink at the rim, transparent outside. Shared and cached.
 */
export function petalTexture() {
  if (petal) return petal;

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = PETAL_SIZE;
  const ctx = canvas.getContext('2d');
  const half = PETAL_SIZE / 2;
  const rx = half * 0.88;
  const ry = half * 0.5;

  ctx.translate(half, half);
  ctx.rotate(PETAL_ROTATION);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  gradient.addColorStop(0, PETAL_CENTER);
  gradient.addColorStop(1, PETAL_EDGE);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  petal = new THREE.CanvasTexture(canvas);
  petal.colorSpace = THREE.SRGBColorSpace;
  return petal;
}

/**
 * Vertical stripes on a solid base, for roof tiles and similar repeats.
 * Every `period` px gets a lighter stripe and, halfway along, a darker one.
 * The canvas width is a whole number of periods so the texture tiles seamlessly.
 * @param {object} opts
 * @param {string} opts.base   base CSS colour
 * @param {string} opts.light  lighter stripe colour
 * @param {string} opts.dark   darker stripe colour
 * @param {number} [opts.period]  px between stripes
 * @param {number} [opts.periods] stripes per texture
 * @param {[number, number]} [opts.repeat]  texture repeat (u, v)
 * @returns {THREE.CanvasTexture} an sRGB, repeat-wrapped texture
 */
export function stripeTexture({ base, light, dark, period = 10, periods = 6, repeat = [1, 1] }) {
  const canvas = document.createElement('canvas');
  canvas.width = period * periods;
  canvas.height = 8;

  const ctx = canvas.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let x = 0; x < canvas.width; x += period) {
    ctx.fillStyle = light;
    ctx.fillRect(x, 0, Math.max(1, Math.round(period * 0.3)), canvas.height);
    ctx.fillStyle = dark;
    ctx.fillRect(x + Math.round(period * 0.6), 0, Math.max(1, Math.round(period * 0.2)), canvas.height);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(...repeat);
  return texture;
}
