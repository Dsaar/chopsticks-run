// Landing page entry: seal logo + favicon, dialogs, and the buttons that
// lead into the game. The 3D scene arrives in Stage 2.

import { SEAL_SVG, applySealFavicon } from '../shared/seal.js';

const GAME_MODES = ['camera', 'mouse'];

/**
 * Go to the game in the given mode. Kept as its own function so a later
 * stage can swap in the camera dive before navigating.
 */
export function enterGame(mode) {
  const safeMode = GAME_MODES.includes(mode) ? mode : 'mouse';
  window.location.href = `game.html?mode=${safeMode}`;
}

function mountSeal() {
  for (const el of document.querySelectorAll('[data-seal]')) {
    el.innerHTML = SEAL_SVG;
  }
  applySealFavicon();
}

function wireDialogs() {
  for (const button of document.querySelectorAll('[data-open]')) {
    const dialog = document.getElementById(button.dataset.open);
    if (!(dialog instanceof HTMLDialogElement)) continue;
    button.addEventListener('click', () => dialog.showModal());
  }

  // A click whose target is the <dialog> itself landed on the backdrop,
  // because all visible content sits inside .modal__inner.
  for (const dialog of document.querySelectorAll('dialog')) {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  }
}

function wireEnterButtons() {
  for (const button of document.querySelectorAll('[data-enter]')) {
    button.addEventListener('click', () => enterGame(button.dataset.enter));
  }
}

mountSeal();
wireDialogs();
wireEnterButtons();

// Reveal the hero. Later this waits for the 3D scene to be ready.
if (document.readyState === 'complete') {
  document.body.classList.add('ready');
} else {
  window.addEventListener('load', () => document.body.classList.add('ready'), { once: true });
}
