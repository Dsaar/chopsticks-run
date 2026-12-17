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

// ── Popups ──────────────────────────────────────────────────────────────
const POP_DURATION_MS = 900; // matches the .pop animation in game.css
const POP_EDGE_X = 48; // px kept from the left/right edges
const POP_EDGE_Y = 64; // px kept from the top/bottom edges

/**
 * Float a short word (e.g. "Miss") up from a screen point and fade it out.
 * The position is clamped inside the screen edges.
 * @param {string} text
 * @param {number} x      CSS px from the left
 * @param {number} y      CSS px from the top
 * @param {string} color  any CSS colour, e.g. 'var(--coral)'
 */
export function pop(text, x, y, color) {
  const el = document.createElement('div');
  el.className = 'pop';
  el.setAttribute('aria-hidden', 'true');
  el.textContent = text;
  el.style.color = color;
  el.style.left = `${clamp(x, POP_EDGE_X, window.innerWidth - POP_EDGE_X)}px`;
  el.style.top = `${clamp(y, POP_EDGE_Y, window.innerHeight - POP_EDGE_Y)}px`;
  document.body.append(el);

  const remove = () => el.remove();
  el.addEventListener('animationend', remove, { once: true });
  // Backup in case the animation never runs (e.g. a hidden tab).
  setTimeout(remove, POP_DURATION_MS + 200);
}

function clamp(v, min, max) {
  return max < min ? (min + max) / 2 : Math.min(max, Math.max(min, v));
}
