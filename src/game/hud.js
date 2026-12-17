// HUD: stats panel, pinch meter, start overlay and status line.
// Markup lives in game.html; this module only reads and writes it.

const $ = (id) => document.getElementById(id);

const els = {
  caught: $('statCaught'),
  missed: $('statMissed'),
  dishes: $('statDishes'),
  hand: $('handStatus'),
  pinch: $('pinchLabel'),
  pinchFill: $('pinchFill'),
  status: $('status'),
  start: $('startOverlay'),
};

/** Refresh the stats panel. `spawned` / `total` show as the Dishes count. */
export function update({ caught, missed, spawned, total }) {
  els.caught.textContent = String(caught);
  els.missed.textContent = String(missed);
  els.dishes.textContent = `${spawned}/${total}`;
}

/** Set the gold #status line on the start overlay. */
export function setStatus(text) {
  els.status.textContent = text;
}

/**
 * Update the top-right pinch panel.
 * @param {object} p
 * @param {string} [p.label]  text for the small hand line, e.g. "Hand: open"
 * @param {boolean} [p.on]    true lights the PINCH label mint
 * @param {number} [p.fill]   meter fill, 0..1
 */
export function setPinch({ label, on, fill }) {
  if (label !== undefined) els.hand.textContent = label;
  if (on !== undefined) els.pinch.classList.toggle('on', on);
  if (fill !== undefined) {
    const f = Math.min(1, Math.max(0, fill));
    els.pinchFill.style.transform = `scaleX(${f})`;
  }
}

/**
 * Open the start overlay as a modal dialog. It stays open until a mode is
 * picked (Escape can't dismiss it), then calls onPick('camera' | 'mouse').
 */
export function showStartOverlay(onPick) {
  const dialog = els.start;
  dialog.addEventListener('cancel', (e) => e.preventDefault());
  for (const btn of dialog.querySelectorAll('[data-mode]')) {
    btn.addEventListener('click', () => {
      dialog.close();
      onPick(btn.dataset.mode);
    });
  }
  dialog.showModal();
}

/** Close the start overlay if it is open. */
export function hideStartOverlay() {
  if (els.start.open) els.start.close();
}
