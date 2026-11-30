// All landing props in one call. Each one lives in a model slot
// (src/shared/models.js) holding its procedural fallback.

import { addPalace } from './hanok.js';
import { addBridge } from './bridge.js';
import { addLanterns } from './lantern.js';
import { addTrees } from './tree.js';
import { addBowl } from './bowl.js';
import { addFork } from './fork.js';

export function buildProps(scene) {
  return {
    palace: addPalace(scene),
    bridge: addBridge(scene),
    lanterns: addLanterns(scene),
    trees: addTrees(scene),
    bowl: addBowl(scene),
    fork: addFork(scene),
  };
}
