// The words of an OpenStreetMap search result.

/** A name in every language of the dictionary that OpenStreetMap knows, or else the plain name. */
export function osmNames(result, codes) {
  const out = codes.filter((c) => result.names['name:' + c]).map((c) => ({ lang: c, name: result.names['name:' + c] }));
  if (!out.length) out.push({ lang: codes.includes('en') ? 'en' : codes[0], name: result.names.name || result.name.split(',')[0] });
  return out;
}

/** The title of a row, and under it the type with the last part of the address. */
export function osmText(name, typeLabel) {
  const parts = name.split(',').map((x) => x.trim());
  return { title: parts[0], sub: typeLabel + (parts.length > 1 ? ' · ' + parts.at(-1) : '') };
}
