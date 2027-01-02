/** A Set that calls `changed` when its content really changed, so that what is drawn from it can follow. */
export function notifySet(changed) {
  const set = new Set();
  const { add, delete: remove, clear } = Set.prototype;
  const tell = (run) => {
    const before = set.size,
      out = run();
    if (set.size !== before) changed();
    return out;
  };
  return Object.assign(set, {
    add: (value) => (tell(() => add.call(set, value)), set),
    delete: (value) => tell(() => remove.call(set, value)),
    clear: () => tell(() => clear.call(set)),
  });
}
