// Search OpenStreetMap and add one result as a border.
import { flush } from 'solid-js';
import { fitOutline, previewOutline } from '../../effects.borders.js';
import { legacy } from './legacy.js';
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
