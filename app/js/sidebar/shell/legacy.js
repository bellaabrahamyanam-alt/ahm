// What the shell takes from the classic scripts: the open tab (layout.js), the Period and the Moment.
export const legacy = {
  facts: () => ({
    tab: curTab,
    periodOn: typeof periodActive === 'function' && periodActive(),
    canTime: !!window.ftSpan?.(),
  }),
  tab: (name) => tab(name),
  openMoment() {
    if (AHM.state.get('time').at === null) tbOpen();
  },
};
