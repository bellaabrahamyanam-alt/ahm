// The layer form. Pure.

/** A stored approximate or range date keeps all four modes so that nothing is lost. */
export const dateModes = (date) => (date && (date.mode === 'approx' || date.mode === 'range') ? {} : { modes: ['none', 'exact'] });

/** The layer to save, from the values of the form. */
export function layerBody(v) {
  return {
    id: v.id,
    names: v.names,
    descriptions: v.descriptions.map((d) => ({ lang: d.lang, text: d.text.trim() })).filter((d) => d.text),
    category: v.category || null,
    date_from: v.from,
    date_to: v.to,
    color: v.useColor ? v.custom || v.swatch || v.fallback : null,
  };
}
