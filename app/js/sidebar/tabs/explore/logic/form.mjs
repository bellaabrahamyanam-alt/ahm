// The checks of the place form: every problem belongs to a field, and the values come out only when all are right. Pure.
import { RADIUS_RULE, radiusOk } from './evidence.mjs';

export const MAX_HEIGHT_M = 9000;

/** The point types of the dictionary, sorted by name; a current type that is not in the dictionary stays. */
export function pointTypes(types, current, name) {
  const codes = types.filter((t) => t.geometry === 'point').map((t) => t.code);
  if (current && !codes.includes(current)) codes.push(current);
  return codes.map((code) => ({ code, name: name(code) })).sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * raw = the values of the form as typed; from and to are read dates, dateError/nameError the message of a field that
 * could not be read. d = { langs, dateOrder(from, to) throws }. → { errors: [[field, message]], value | null }
 */
export function checkPlace(raw, d) {
  const errors = [],
    flag = (field, message) => errors.push([field, message]);
  if (raw.nameError) flag('names', raw.nameError);
  else if (!raw.names.length) flag('names', 'Give the place at least one name.');
  raw.names
    .filter((n) => !d.langs.includes(n.lang))
    .forEach((n) => flag('names', `The language “${n.lang || '?'}” is not in the list. Ask an administrator to add it.`));

  const mountain = raw.type === 'mountain';
  const height = mountain && raw.height !== '' ? Number(raw.height) : null;
  if (height !== null && !(Number.isInteger(height) && height >= 0 && height <= MAX_HEIGHT_M))
    flag('height', `Height must be a whole number of metres from 0 to ${MAX_HEIGHT_M}.`);
  if (!mountain) {
    try {
      if (raw.dateError) throw Error(raw.dateError);
      d.dateOrder(raw.from, raw.to);
    } catch (e) {
      flag('when', e.message);
    }
  }
  const radius = raw.radius === '' ? null : Number(raw.radius);
  if (radius !== null && !radiusOk(radius)) flag('radius', RADIUS_RULE);
  const lat = parseFloat(raw.lat),
    lon = parseFloat(raw.lon);
  if (!onGlobe(lon, lat)) flag('position', 'Latitude must be between −90 and 90, longitude between −180 and 180.');

  const value = {
    lat,
    lon,
    type: raw.type,
    names: raw.names,
    date_from: mountain ? null : raw.from,
    date_to: mountain ? null : raw.to,
    height_m: height,
    certainty: raw.certainty || null,
    sources: raw.sources,
    radius_m: radius,
  };
  return { errors, value: errors.length ? null : value };
}

export const onGlobe = (lon, lat) => lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
