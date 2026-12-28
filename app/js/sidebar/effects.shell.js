// What the shell changes outside its own elements: CSS variables, the remembered sizes, the map.
export const setVar = (element, name, value) =>
  value === null ? element.style.removeProperty(name) : element.style.setProperty(name, value);
export const rootVar = (name, value) => setVar(document.documentElement, name, value);
export const resized = () => requestAnimationFrame(() => AHM.emit('sidebar:resized'));

export function remember(key, value) {
  try {
    value === null ? localStorage.removeItem(key) : localStorage.setItem(key, value);
  } catch (e) {
    // private mode: the size is not remembered
  }
}
export function remembered(key) {
  try {
    return +localStorage.getItem(key);
  } catch (e) {
    return 0;
  }
}
