// Seal logo: a red ink-seal square holding a cream fork whose fourth tine
// is dashed and faded, the fork that can't be found. Shared by both pages.

export const SEAL_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48" aria-hidden="true" focusable="false">
  <rect x="0" y="0" width="48" height="48" rx="8" fill="#B8322A"/>
  <rect x="3.5" y="3.5" width="41" height="41" rx="5.5" fill="none" stroke="#F3E6C4" stroke-width="1" opacity="0.85"/>
  <g fill="none" stroke="#F3E6C4" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
    <line x1="18" y1="10" x2="18" y2="21"/>
    <line x1="22" y1="10" x2="22" y2="21"/>
    <line x1="26" y1="10" x2="26" y2="21"/>
    <line x1="30" y1="10" x2="30" y2="21" stroke-dasharray="2.2 2.6" opacity="0.4"/>
    <path d="M18 21 Q18 27.5 24 27.5 Q30 27.5 30 21"/>
    <line x1="24" y1="27.5" x2="24" y2="39"/>
  </g>
</svg>`;

/** The seal as a data URL, e.g. for a favicon. */
export function sealDataUrl() {
  return `data:image/svg+xml,${encodeURIComponent(SEAL_SVG)}`;
}

/** Add (or replace) the page favicon with the seal. */
export function applySealFavicon(doc = document) {
  let link = doc.querySelector('link[rel="icon"]');
  if (!link) {
    link = doc.createElement('link');
    link.rel = 'icon';
    doc.head.append(link);
  }
  link.type = 'image/svg+xml';
  link.href = sealDataUrl();
}
