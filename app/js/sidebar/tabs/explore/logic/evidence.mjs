// Certainty, radius and sources of a place or a border (T-046). The Borders tab reads them too (bridge.js publishes them).
export const CERT_LABELS = { exact: 'Exact', approximate: 'Approximate', disputed: 'Disputed' };
export const MAX_RADIUS_M = 1000000;
export const LANG_HINT = 'Language missing? Ask an administrator to add it (Languages tab).';
export const radiusText = (m) => (m < 1000 ? `${m} m` : `${Math.round(m / 100) / 10} km`);

export const radiusOk = (n) => Number.isInteger(n) && n >= 1 && n <= MAX_RADIUS_M;
export const RADIUS_RULE = `Radius must be a whole number of metres from 1 to ${MAX_RADIUS_M}.`;

/** certainty, sources and (places) radius from a form. null / [] mean "none": a save with them removes what was there. */
export function readEvidence(root, withRadius) {
  const out = {
    certainty: root.querySelector('.pf-cert').value || null,
    sources: [...root.querySelectorAll('.pf-srcs input')].filter((i) => i.checked).map((i) => i.value),
  };
  if (!withRadius) return out;
  const text = root.querySelector('.pf-rad').value.trim();
  if (text !== '' && !radiusOk(Number(text))) throw Error(RADIUS_RULE);
  return { ...out, radius_m: text === '' ? null : Number(text) };
}
