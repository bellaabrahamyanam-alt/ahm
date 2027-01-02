// Helpers the Borders and Routes tabs still call from Explore. Temporary, until they use the Solid controls.
import { readEvidence } from '../logic/evidence.mjs';

export function exSqMark(color) {
  const i = kit.tpl('t-sqmark');
  i.style.setProperty('--c', color);
  return i;
}

/** One type filter chip: label, count, an optional mark node; on = selected. */
export function exChip(label, count, on, key, val, mark) {
  const b = kit.tpl('t-ex-tchip');
  kit.fill(b, { label, count });
  b.classList.toggle('on', on);
  b.setAttribute('aria-pressed', String(on));
  b.dataset[key] = val;
  if (mark !== undefined) {
    const host = b.querySelector('[data-mark]');
    host.hidden = false;
    host.append(mark);
  }
  return b;
}

export const evidenceRead = readEvidence;

const srcTag = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text });

function sourceRow(source, ticked) {
  const row = srcTag('label', 'pf-src', ''),
    box = Object.assign(document.createElement('input'), { type: 'checkbox', value: source.id, checked: ticked.includes(source.id) });
  row.append(box, ' ' + source.title);
  return row;
}

/** "Add source" inside a border form: saves it, lists it ticked, keeps the other ticks. */
export async function evidenceAddSource(root) {
  const box = root.querySelector('.pf-newsrc'),
    err = box.querySelector('.pf-srcerr'),
    title = box.querySelector('.pf-st').value.trim();
  err.textContent = '';
  try {
    if (!title) throw Error('Give the source a title.');
    const saved = await postJSON(AHM_CONFIG.url.sourceSave, { title, citation: box.querySelector('.pf-sc').value.trim(), url: box.querySelector('.pf-su').value.trim() });
    sources = (await loadSources()).slice();
    const ticked = [...root.querySelectorAll('.pf-srcs input')].filter((i) => i.checked).map((i) => i.value).concat(saved.id);
    root.querySelector('.pf-srcs').replaceChildren(...(sources.length ? sources.map((s) => sourceRow(s, ticked)) : [srcTag('div', 'sn', 'No sources yet. Add the first one below.')]));
    box.querySelectorAll('input').forEach((i) => (i.value = ''));
    box.open = false;
  } catch (e) {
    err.textContent = e.message;
  }
}
