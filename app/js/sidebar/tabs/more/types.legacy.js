// What the Types list takes from the classic scripts. The editor sheet is still admin.js.
import { typeGroups, typeLine } from './logic/types.mjs';

export const typesLegacy = {
  model(open) {
    const lang = document.getElementById('lang').value,
      can = !!AHM_CONFIG.canTypeAdmin;
    return {
      can,
      line: typeLine(can, types.length),
      empty: !types.length,
      groups: typeGroups(types, {
        name: (code) => typeLabel(code, lang),
        count: typeUsage(),
        open,
        editing: tyEditing,
      }),
    };
  },
  /** The picture of a type: as the map draws a point, else the small shape icon. */
  icon: (row) => (row.geometry === 'point' ? mrCanvas(row.code) : mrShapeImg(row.code)),
  add: (geometry) => tyOpenEditor(null, geometry),
  edit(code) {
    const type = types.find((t) => t.code === code);
    tyOpenEditor(type, type.geometry);
  },
};
