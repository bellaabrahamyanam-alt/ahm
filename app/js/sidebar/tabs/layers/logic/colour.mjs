// The colour of the layer form: one swatch or one colour of its own. { swatch: '' or a hex, own, picker: what the picker holds }.
const same = (a, b) => a.toLowerCase() === b.toLowerCase();

/** The swatches offered; a stored colour that is none of them is one more. */
export const swatchList = (all, stored) => (!stored || all.some((c) => same(c, stored)) ? all : [...all, stored]);

export const startColour = (all, stored) => ({
  swatch: (stored && swatchList(all, stored).find((c) => same(c, stored))) || '',
  own: false,
  picker: (stored || all[0]).toLowerCase(),
});

export const pickSwatch = (colour, swatch) => ({ ...colour, swatch, own: false });
export const pickOwn = (colour, hex) => ({ swatch: '', own: true, picker: hex });
/** "Use a colour" with nothing chosen: the first swatch. */
export const ensureColour = (colour, all) => (colour.swatch || colour.own ? colour : pickSwatch(colour, all[0]));
