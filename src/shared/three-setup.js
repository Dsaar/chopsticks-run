// Global three.js setup. Import this FIRST in every page entry, before any
// module that creates a THREE.Color or material.

import * as THREE from 'three';

// Before r152, three.js treated hex colours as already linear and lit them
// as-is. Turning colour management off restores that legacy behaviour: our
// hex values feed straight into the lighting maths, then get sRGB-encoded on
// output, which gives the scene a brighter, flatter, painterly look. Canvas
// textures still declare SRGBColorSpace so they decode correctly.
THREE.ColorManagement.enabled = false;

// Since r155, light intensities are physically based and come out about π
// times dimmer than the legacy units. Multiply every light intensity
// (hemisphere, directional, ambient, point) by this to match the
// pre-r155 legacy brightness.
export const LIGHT_SCALE = Math.PI;
