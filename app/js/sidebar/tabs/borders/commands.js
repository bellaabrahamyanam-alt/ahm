// Add borders: a result of the OpenStreetMap search, or the outlines of a GeoJSON file.
import { flush } from 'solid-js';
import { fitOutline, previewOutline } from '../../effects.borders.js';
import { legacy } from './legacy.js';
import { outlineName, outlines } from './logic/geojson.mjs';
import { osmNames, osmText } from './logic/osm.mjs';
import { setSearch } from './store.js';

const publish = (status, rows = []) => {
  setSearch({ status, rows });
  flush();
};

export async function run(text) {
  const q = text.trim();
  legacy.keep(q);
  if (!q) return;
  publish({ kind: 'loading', text: 'Searching…' });
  try {
    const results = await legacy.geocode(q);
    if (!results.length)
      return publish({ kind: 'empty', text: 'Nothing with an outline found. Try another spelling, or draw it.' });
    publish(
      null,
      results.map((result) => {
        const type = legacy.typeOf(result);
        return { result, type, ...osmText(result.name, legacy.label(type)) };
      })
    );
  } catch (e) {
    publish({ kind: 'down', text: e.message, retry: () => run(legacy.query()) });
  }
}

export function show(result) {
  previewOutline(result.geometry);
  fitOutline(legacy.corners(result.geometry));
}

export async function add(result) {
  legacy.message('Adding…', true);
  try {
    const id = await legacy.create(result, osmNames(result, legacy.languages()));
    previewOutline(null);
    await legacy.added(id);
  } catch (e) {
    legacy.message(e.message);
  }
}

export async function importFile(file) {
  try {
    const found = outlines(JSON.parse(await file.text()));
    if (!found.length) return legacy.message('No areas or lines found in this file.');
    if (found.length > 100)
      return legacy.message('The file has ' + found.length + ' shapes; the limit is 100 at once. Split it.');
    if (!(await legacy.file.confirm(found.length, legacy.file.full().label))) return;
    const lang = legacy.file.nameLang();
    let n = 0,
      last = null;
    for (const f of found) {
      last = await legacy.file.create(lang, outlineName(f.properties, n + 1), f.geometry);
      legacy.message(`Imported ${++n} of ${found.length}…`, true);
    }
    await legacy.added(last);
  } catch (e) {
    legacy.message('Import failed: ' + e.message);
  }
}
