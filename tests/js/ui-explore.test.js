/* global AHM, newPlace, pickPoint, window, localStorage, innerHeight, innerWidth, places */ // page globals, used inside pg.evaluate
// Explore tab (tasks/explore.md): the place card (inline, dock, whole panel), the list rows and the notes of a card.
// Real browser (Chromium via Playwright, MapLibre stubbed), like ui-more.test.js.
/* global Option, exLangBuild, Event, postJSON, lyReload, DF_FORMAT_GROUPS, fields, requestAnimationFrame, performance, CSS, editPlace, tab, show, cur, ex, noteText, exRender, document, getComputedStyle, AHM_CONFIG , update, exReset, fillTypes, exLangNode, closeDetail, sources, shapes, pick, MouseEvent, location, rtKeys, rts, curTab, fields */
const { test, ok, eq } = require('./lib/harness');
const { start } = require('./lib/devserver');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const EREBUNI = '5fc6aeac-af61-5222-b88e-6e964b665068'; // a place of the dev data with two notes and a layer

function playwright() {
  for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) {
    try {
      return require(p);
    } catch (e) {
      /* next */
    }
  }
  return null;
}
const STUB = fs.readFileSync(path.join(__dirname, 'ui-more.test.js'), 'utf8').match(/const STUB = `([\s\S]*?)`;/)[1];
const daisy = () => [process.env.AHM_DAISYUI_CSS, path.join(ROOT, 'app', 'node_modules', 'daisyui', 'daisyui.css'), '/tmp/ahm-ui/node_modules/daisyui/daisyui.css', path.join(ROOT, 'tools', 'assets', 'daisyui-5.8.2.css')].filter(Boolean).find((f) => fs.existsSync(f));

function scenario(name, fn) {
  test(name, async () => {
    const pw = playwright();
    if (process.env.AHM_NO_BROWSER || !pw) return console.log('    (browser tests skipped)');
    const S = await start();
    let browser;
    try {
      browser = await pw.chromium.launch();
    } catch (e) {
      await S.stop();
      return console.log('    (Chromium not available: skipped)');
    }
    const pg = await browser.newPage({ viewport: { width: 1100, height: 900 } });
    pg.setDefaultTimeout(8000);
    const errs = [];
    pg.on('pageerror', (e) => errs.push('pageerror ' + e.message + ' ' + String(e.stack).split('\n').slice(0,4).join(' | ')));
    pg.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push('console ' + m.text()));
    await pg.route('**/maplibre-gl*.js', (r) => r.fulfill({ contentType: 'text/javascript', body: '/* stand-in */' }));
    await pg.route((u) => !u.toString().startsWith(S.base) && !/maplibre-gl/.test(u.toString()), (r) => r.abort());
    const dz = daisy();
    if (dz) await pg.route('**/daisyui@*/daisyui.css', (r) => r.fulfill({ contentType: 'text/css', path: dz }));
    await pg.addInitScript(STUB);
    try {
      await pg.goto(S.base + '/');
      await pg.waitForTimeout(1200);
      await pg.evaluate(() => tab('explore'));
      await fn(pg, S);
      eq([], errs, 'page errors');
    } finally {
      await browser.close();
      await S.stop();
    }
  });
}
const E = (pg, f, ...a) => pg.evaluate(f, ...a);
const footerShown = (pg) => E(pg, () => getComputedStyle(document.getElementById('foot')).display !== 'none' && document.getElementById('foot').offsetHeight > 0);

scenario('ui-explore: a row click opens the card inline in the list; a second click on its header folds it; the footer stays', async (pg) => {
  await pg.locator(`#list li[data-id="${EREBUNI}"]`).click();
  await pg.waitForSelector('#list li.ex-open .ex-card[data-mode="inline"]');
  ok(await E(pg, () => document.getElementById('detail').hidden), 'the dock is closed while the card is inline');
  eq(1, await pg.locator('#list .ex-card').count(), 'one card');
  ok(await footerShown(pg), 'the Period | Moment footer is visible with the card open');
  eq('Erebuni', (await pg.locator('#list .ex-card .ex-nm').first().textContent()).trim(), 'serif title');
  ok(await pg.locator('#list .ex-card .ex-nn').isVisible() && (await pg.locator('#list .ex-card .ex-ch').isVisible()), 'inline header: note count and chevron');
  eq(0, await pg.locator('#list .ex-card .ex-h [data-ex="close"]:visible').count(), 'no close button in the inline header');
  await pg.locator('#list .ex-card .ex-h').click();
  await pg.waitForFunction(() => !document.querySelector('#list .ex-card'));
  ok(await E(pg, () => cur === null), 'folded: nothing is open');
});

scenario('ui-explore: expand moves the card to the dock, then to the whole panel, collapse returns; the footer is visible in all three', async (pg) => {
  await E(pg, (id) => show(id), EREBUNI);
  await pg.waitForSelector('#list .ex-card');
  await pg.locator('#list .ex-card .ex-tools [data-ex="size"]').click();
  await pg.waitForSelector('#detail .ex-card[data-mode="dock"]');
  ok(await E(pg, () => !document.getElementById('dock').hidden && document.getElementById('detail').contains(document.querySelector('.ex-card'))), 'dock shows the card');
  eq(0, await pg.locator('#list .ex-card').count(), 'the list keeps only rows');
  ok(await pg.locator(`#list li.sel[data-id="${EREBUNI}"]`).count() === 1, 'its row is marked');
  eq(2, await pg.locator('#detail .ex-h .ex-ib:visible').count(), 'dock header: expand and close');
  eq(0, await pg.locator('#detail .ex-tools:visible').count(), 'the dock card has no tools row (s97)');
  ok(await footerShown(pg), 'footer visible in the dock');
  await pg.locator('#detail .ex-h [data-ex="size"]:visible').click();
  await pg.waitForSelector('#detail .ex-card[data-mode="full"]');
  ok(await E(pg, () => document.body.classList.contains('ex-full') && getComputedStyle(document.querySelector('#side .body')).display === 'none'), 'whole panel: the list is hidden');
  eq(2, await pg.locator('#detail .ex-h .ex-ib:visible').count(), 'whole-panel header: collapse and close');
  ok(await footerShown(pg), 'footer visible on the whole panel');
  await pg.locator('#detail .ex-h [data-ex="size"]:visible').click();
  await pg.waitForSelector('#detail .ex-card[data-mode="dock"]');
  await pg.locator('#detail .ex-h [data-ex="close"]').click();
  await pg.waitForFunction(() => document.getElementById('detail').hidden);
  ok(await E(pg, () => cur === null && !document.querySelector('.ex-card')), 'closed');
});

scenario('ui-explore: names carry their language tag; layers show as chips; the visitor has no edit buttons and a lock line', async (pg) => {
  await E(pg, (id) => show(id), EREBUNI);
  await pg.waitForSelector('#list .ex-card');
  const names = await pg.locator('#list .ex-card .ex-name').allTextContents();
  ok(names.length >= 2 && names.every((n) => /[A-Za-z]{2}$/i.test(n.trim())), 'each name ends with its language tag: ' + names.join(' | '));
  eq(1, await pg.locator('#list .ex-card [data-lychips] .ex-chip').count(), 'one layer chip (Urartian fortresses)');
  ok(await pg.locator('#list .ex-card [data-ex="addnote"]').isVisible() && (await pg.locator('#list .ex-card [data-ex="edit"]').isVisible()), 'editor: edit and Add note');
  await E(pg, async (id) => {
    AHM_CONFIG.canEdit = false;
    AHM_CONFIG.loggedIn = false;
    AHM_CONFIG.loginUrl = '/login';
    await show(id);
  }, EREBUNI);
  await pg.waitForSelector('#list .ex-card');
  eq(0, await pg.locator('#list .ex-card [data-can]:visible').count(), 'visitor: no edit control is visible');
  ok(await pg.locator('#list .ex-card [data-lock]').isVisible() && (await pg.locator('#list .ex-card [data-lock] a').textContent()) === 'Log in', 'lock line with Log in');
});

scenario('ui-explore: a long note is clamped to 3 lines with Show more / Show less; Expand all opens every long note', async (pg) => {
  await E(pg, async (id) => {
    await show(id);
    const ids = ex.data.ns.map((n) => n.id);
    ids.forEach((i) => (noteText[i] = Array.from({ length: 30 }, (_, k) => 'A long sentence number ' + k + '.').join(' ')));
    exRender();
  }, EREBUNI);
  await pg.waitForSelector('#list .ex-card .ex-note');
  const first = pg.locator('#list .ex-card .ex-note').first();
  ok(await first.locator('[data-ex="more"]').isVisible(), 'Show more is offered');
  eq('Show more', (await first.locator('[data-ex="more"]').textContent()).trim());
  ok((await first.locator('p').evaluate((p) => p.clientHeight)) < 70, 'folded to about 3 lines');
  await first.locator('[data-ex="more"]').click();
  eq('Show less', (await first.locator('[data-ex="more"]').textContent()).trim());
  ok((await first.locator('p').evaluate((p) => p.clientHeight)) > 100, 'opened');
  await first.locator('[data-ex="more"]').click();
  eq('Expand all', (await pg.locator('#list .ex-card [data-ex="expandall"]').textContent()).trim());
  await pg.locator('#list .ex-card [data-ex="expandall"]').click();
  eq(0, await pg.locator('#list .ex-card .ex-note p.ex-clamp').count(), 'every long note is open');
  eq('Collapse all', (await pg.locator('#list .ex-card [data-ex="expandall"]').textContent()).trim());
});

scenario('ui-explore: filters - chips, count line, removable active chips, Clear all, empty state with Reset, sort, fit', async (pg) => {
  const total = await pg.locator('#list > li.ex-row').count();
  ok(total > 3, 'the list has rows');
  eq(String(total), await pg.locator('#count b').textContent(), 'count line shows all places');
  ok(!(await pg.locator('#fpanel').isVisible()), 'filter panel starts folded');
  await pg.locator('#fbtn').click();
  ok(await pg.locator('#fpanel').isVisible(), 'filter button opens the panel');
  eq('true', await pg.locator('#fbtn').getAttribute('aria-expanded'));
  await pg.locator('#typeChips [data-t]').first().click();
  eq('1', (await pg.locator('#fcount').textContent()).trim(), 'badge counts the filters');
  ok((await pg.locator('#count').textContent()).includes(' of '), 'count line reads "N of M places"');
  eq(1, await pg.locator('#fActive .ex-chip').count(), 'one active chip');
  await pg.locator('#fActive [data-clear]').click();
  eq(0, await pg.locator('#fActive .ex-chip').count(), 'the chip removes its filter');
  eq(String(total), await pg.locator('#count b').textContent());
  await pg.locator('#q').fill('zzzzqqq');
  await pg.waitForSelector('#list .ex-emp');
  eq('No places match.', (await pg.locator('#list .ex-emp b').textContent()).trim());
  await pg.locator('#list [data-ex="reset"]').click();
  eq('', await pg.locator('#q').inputValue(), 'Reset filters clears the search');
  eq(total, await pg.locator('#list > li.ex-row').count(), 'all rows are back');
  await pg.locator('#sortBtn').click();
  eq('date', await pg.locator('#sort').inputValue(), 'the sort icon cycles to By date');
  ok((await pg.locator('#sortBtn').getAttribute('title')).includes('By date'), 'its tooltip names the current order');
  eq(total, await pg.locator('#list > li.ex-row').count(), 'sort keeps the rows');
  await pg.locator('#fit').click();
});

// No markup from strings (AGENTS.md section 4): scans the Explore files; the self-test plants a violation and must see it.
const BANNED = /\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML|\besc\(/;
function violations(src) {
  return src.split('\n').flatMap((l, i) => (BANNED.test(l.replace(/\/\/.*$/, '')) ? [i + 1] : []));
}
test('ui-explore: no markup is built from strings in the Explore files (self-test: a planted violation is caught)', () => {
  eq([2], violations('const a = 1;\nel.innerHTML = "<b>x</b>";'), 'planted innerHTML is caught');
  eq([1], violations('x.insertAdjacentHTML("beforeend", s)'), 'planted insertAdjacentHTML is caught');
  eq([], violations('el.textContent = "ok"; // innerHTML in a comment'), 'a comment is not a violation');
  // placeform.js is stage 3 and still v1; the finished Explore files must be clean
  for (const f of ['places.js', 'searchfield.js']) {
    const src = fs.readFileSync(path.join(ROOT, 'app', 'js', 'sidebar', f), 'utf8');
    eq([], violations(src), f + ' builds no markup from strings');
  }
});

scenario('ui-explore: the place form validates every field inline, keeps the values, and shows "Save failed: HTTP 500"', async (pg) => {
  await E(pg, async (id) => {
    await show(id);
    editPlace(cur);
  }, EREBUNI);
  await pg.waitForSelector('#detail .ex-pf');
  const f = (s) => pg.locator('#detail ' + s);
  ok((await f('.ahm-name').count()) >= 1, 'a name card per name');
  await E(pg, () => {
    const n = document.querySelector('#detail [data-type] .ahm-pills'); // the pill may sit in the "+N" picker at this width
    n._set('mountain');
    n.dispatchEvent(new Event('change', { bubbles: true }));
  });
  ok(await f('[data-height]').isVisible() && !(await f('[data-when]').isVisible()), 'a mountain shows Height, hides the dates');
  await f('[data-f=height]').fill('9500');
  await f('[data-f=radius]').fill('0');
  await f('[data-f=lat]').fill('95');
  for (const i of await f('.ahm-name [data-value=name]').all()) await i.fill('');
  await f('[data-act=save]').click();
  const msgs = await pg.locator('#detail [data-field-error]').allTextContents();
  const has = (re) => ok(msgs.some((m) => re.test(m)), String(re) + ' in ' + JSON.stringify(msgs));
  has(/^Height must be a whole number of metres from 0 to 9000\./);
  has(/^Radius must be a whole number of metres from 1 to 1000000\./);
  has(/^Latitude must be between −90 and 90/);
  has(/^Give the place at least one name\./);
  eq('9500', await f('[data-f=height]').inputValue(), 'the typed value is kept');
  await f('.ahm-name [data-value=name]').first().fill('Erebuni');
  await f('[data-f=height]').fill('900');
  await f('[data-f=radius]').fill('');
  await f('[data-f=lat]').fill('40.1');
  await pg.route('**/save*', (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{}' }));
  await f('[data-act=save]').click();
  await pg.waitForFunction(() => /Save failed: HTTP 500/.test(document.querySelector('#detail [data-pferr]').textContent));
  eq(0, await pg.locator('#detail [data-field-error]').count(), 'no field error once the values are right');
});

scenario('ui-explore: the open card is the list item - one box, one left edge, as wide as the list; row/tile/tools sizes are the design numbers', async (pg) => {
  await E(pg, (id) => show(id), EREBUNI);
  await pg.waitForSelector('#list > li.ex-open > .ex-card');
  const g = await E(pg, () => {
    const l = document.getElementById('list').getBoundingClientRect(),
      li = document.querySelector('#list > li.ex-open'),
      c = li.querySelector('.ex-card').getBoundingClientRect(),
      cs = getComputedStyle(li),
      before = getComputedStyle(li, '::before').content;
    const row = document.querySelector('#list > li.ex-row');
    return {
      right: Math.round(c.right * 10) / 10 - Math.round(l.right * 10) / 10,
      left: Math.round(c.left * 10) / 10 - Math.round(l.left * 10) / 10,
      wrapperBg: cs.backgroundColor,
      wrapperBefore: before,
      boxes: li.querySelectorAll('.ex-card').length,
      edges: li.querySelectorAll('.ex-card::before, [class*=edge]').length,
      row: row.getBoundingClientRect().height,
      tile: row.querySelector('.ex-mk').getBoundingClientRect().width,
      tools: [...document.querySelectorAll('.ex-card .ex-tools .ex-ib')].map((b) => b.getBoundingClientRect().width),
      icons: [...document.querySelectorAll('.ex-card .ex-tools .ex-ib use')].map((u) => u.getAttribute('href')),
    };
  });
  eq(0, g.right, 'the card ends at the right edge of the list');
  eq(0, g.left, 'the card starts at the left edge of the list');
  eq('rgba(0, 0, 0, 0)', g.wrapperBg, 'no wrapper background around the card');
  ok(g.wrapperBefore === 'none' || g.wrapperBefore === 'normal', 'no second left bar on the list item');
  eq(1, g.boxes, 'one card box');
  ok(Math.abs(g.row - 56) < 1, 'row is 56px high, was ' + g.row);
  eq(32, g.tile, 'marker tile 32px');
  ok(g.tools.every((w) => w === 32), 'tool buttons are 32px');
  eq(['#mr-pencil', '#ex-nav', '#ex-locate', '#ex-fit'], g.icons, 'tools: edit, directions, locate, enlarge (add to a layer is the button of the Layers section)');
});

for (const W of [320, 400, 460]) {
  scenario('ui-explore: with a monospace font at a ' + W + 'px panel no card, row or chip overflows or ends before its container edge', async (pg) => {
    await pg.addStyleTag({ content: '#side * { font-family: monospace !important }' });
    await E(pg, (w) => (document.querySelector('aside').style.width = w + 'px'), W);
    await E(pg, (id) => show(id), EREBUNI);
    await pg.waitForSelector('#list > li.ex-open > .ex-card');
    await pg.waitForTimeout(300);
    const bad = await E(pg, () => {
      const out = [],
        list = document.getElementById('list').getBoundingClientRect(),
        card = document.querySelector('.ex-card').getBoundingClientRect();
      if (Math.abs(card.right - list.right) > 1 || Math.abs(card.left - list.left) > 1) out.push('card not the width of the list: ' + card.left + '-' + card.right + ' vs ' + list.left + '-' + list.right);
      document.querySelectorAll('#list .ex-row, .ex-card .ex-chip, .ex-card .ex-ib, .ex-card .ex-note, .ex-card .ex-names, .ex-card .ex-b').forEach((e) => {
        if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') return;
        const r = e.getBoundingClientRect(),
          box = (e.closest('.ex-card') || document.getElementById('list')).getBoundingClientRect();
        if (r.width && (r.right > box.right + 1 || r.left < box.left - 1)) out.push(e.className + ' sticks out: ' + r.left + '-' + r.right + ' in ' + box.left + '-' + box.right);
        if (e.scrollWidth > e.clientWidth + 1 && !/ex-nm|ex-chip|ex-b/.test(e.className)) out.push(e.className + ' is cut: ' + e.scrollWidth + ' > ' + e.clientWidth);
      });
      const rows = [...document.querySelectorAll('#list > li.ex-row')].map((e) => e.getBoundingClientRect().right);
      if (rows.some((r) => Math.abs(r - list.right) > 1)) out.push('a row ends before the list edge');
      return out;
    });
    eq([], bad, 'no overflow at ' + W);
  });
}

// ---- correction 3 ----
// Menus of the Explore tab: "Add to a layer" = in-flow list inside the card (no popover); the language "+N" picker and the date format menu
// are <details> menus (position:absolute, and position:fixed only inside @supports anchor-name): none of them is a top-layer popover.
scenario('ui-explore: "Add to a layer" is an in-flow list in the card, works with anchor positioning off, one click adds the layer', async (pg) => {
  await pg.addStyleTag({ content: '#side .ex-menu{position:static !important;position-anchor:none !important;position-area:none !important;inset:auto !important}' });
  await E(pg, async (id) => {
    for (const name of ['Second layer', 'Third layer']) await postJSON(AHM_CONFIG.url.layerSave, { layer: { names: [{ lang: 'en', name }], descriptions: [], category: null, date_from: null, date_to: null, color: '#b5651d' } });
    await lyReload();
    await show(id);
  }, EREBUNI);
  await pg.waitForSelector('#list .ex-card');
  eq(0, await pg.locator('#side [popover]').count(), 'no top-layer popover in the Explore tab');
  eq(1, await pg.locator('#list .ex-card [data-addto] .ahm-addly').count(), 'one "Add to a layer" menu in the card');
  const list = pg.locator('#list .ex-card [data-addto] .ahm-addly > .ahm-menu');
  ok(await list.isHidden(), 'closed at first');
  const chips0 = await pg.locator('#list .ex-card [data-lychips] .ex-chip').count();
  const button = pg.locator('#list .ex-card [data-addto] summary');
  await button.click();
  ok(await list.isVisible(), 'the button opens it');
  await button.click();
  ok(await list.isHidden(), 'and closes it');
  await button.click();
  ok(await list.isVisible(), 'and opens it again');
  await pg.keyboard.press('Escape');
  ok(await list.isHidden(), 'Escape closes it');
  eq(1, await pg.locator('#list .ex-card').count(), 'and leaves the card open');
  await button.click();
  const req = pg.waitForRequest((r) => r.method() === 'POST' && /layer_members/.test(r.postData() || ''));
  await pg.locator('#list .ex-card [data-addly]').first().click();
  const sent = JSON.parse((await req).postData());
  eq([EREBUNI], sent.layer_members.add, 'the save call adds the place: {layer_members:{id, add:[place]}}');
  await pg.waitForFunction((n) => document.querySelectorAll('#list .ex-card [data-lychips] .ex-chip').length === n + 1, chips0);
  ok(await pg.locator('#list .ex-card [data-nolayer]').isHidden(), 'no "Not in any layer" hint');
  ok(await pg.locator('#list .ex-card [data-addto] .ahm-addly > .ahm-menu').isHidden(), 'the list closed');
  for (let i = 0; i < 20 && (await pg.locator('#list .ex-card [data-addly]').count()) !== 0; i++) {
    await pg.locator('#list .ex-card [data-addto] summary').click();
    const n = await pg.locator('#list .ex-card [data-lychips] .ex-chip').count();
    await pg.locator('#list .ex-card [data-addly]').first().click();
    await pg.waitForFunction((m) => document.querySelectorAll('#list .ex-card [data-lychips] .ex-chip').length === m + 1, n);
  }
  await pg.locator('#list .ex-card [data-addto] summary').click();
  eq('No other layers.', (await pg.locator('#list .ex-card [data-addto] [data-none]').textContent()).trim(), 'empty state inside the list');
});

scenario('ui-explore: one chevron turns up when its control is open (header, Show more/less, Expand/Collapse all, +N, format chip); the card folds without overlapping the next row', async (pg) => {
  await E(pg, async (id) => {
    await show(id);
    ex.data.ns.forEach((n) => (noteText[n.id] = Array.from({ length: 30 }, (_, k) => 'A long sentence number ' + k + '.').join(' ')));
    exRender();
  }, EREBUNI);
  await pg.waitForSelector('#list .ex-card .ex-note');
  const rot = (sel) => pg.locator(sel).first().evaluate((e) => getComputedStyle(e).rotate);
  const settle = () => pg.waitForTimeout(260);
  await settle();
  eq('180deg', await rot('#list .ex-card .ex-h .ex-chev'), 'open card: the header chevron points up');
  ok(/rotate/.test(await pg.locator('#list .ex-card .ex-h .ex-chev').evaluate((e) => getComputedStyle(e).transitionProperty)), 'the chevron turns by transition');
  eq(1, await pg.locator('#list .ex-card .ex-h .ex-ch svg').count(), 'one chevron icon, not two');
  const more = '#list .ex-card .ex-note [data-ex="more"]';
  eq('none', await rot(more + ' .ex-chev'), 'Show more: chevron down');
  await pg.locator(more).first().click();
  await settle();
  eq('Show less', (await pg.locator(more).first().textContent()).trim());
  eq('180deg', await rot(more + ' .ex-chev'), 'Show less: chevron up');
  const all = '#list .ex-card [data-ex="expandall"]';
  eq('none', await rot(all + ' .ex-chev'), 'Expand all: chevron down');
  await pg.locator(all).click();
  await settle();
  eq('Collapse all', (await pg.locator(all).textContent()).trim());
  eq('180deg', await rot(all + ' .ex-chev'), 'Collapse all: chevron up');
  // the card folds: sampled on every frame, the card never reaches into the next row and its height only goes down
  await pg.evaluate(() => document.getElementById('list').append(Object.assign(document.createElement('li'), { id: 'probe', textContent: 'next' })));
  const run = await E(pg, () => new Promise((r) => {
    const li = document.querySelector('#list > li.ex-open'), probe = document.getElementById('probe'), bad = [], hs = [];
    const h0 = li.getBoundingClientRect().height;
    document.querySelector('#list .ex-card .ex-h').click();
    const t0 = performance.now();
    (function f() {
      const card = document.querySelector('#list .ex-card');
      if (card) {
        const cr = card.getBoundingClientRect();
        hs.push(Math.round(cr.height));
        if (cr.bottom > probe.getBoundingClientRect().top + 0.5) bad.push(Math.round(performance.now() - t0));
      }
      performance.now() - t0 < 700 && card ? requestAnimationFrame(f) : r({ bad, hs, h0, gone: !document.querySelector('#list .ex-card') });
    })();
  }));
  eq([], run.bad, 'no frame where the folding card reaches into the next row');
  ok(run.gone, 'the card is gone at the end');
  ok(new Set(run.hs).size >= 3, 'the height really animates: ' + run.hs.join(','));
  ok(run.hs.every((h, i) => !i || h <= run.hs[i - 1] + 1), 'the height only goes down');
  // reduced motion: no transition
  await pg.emulateMedia({ reducedMotion: 'reduce' });
  await E(pg, (id) => show(id), EREBUNI);
  await pg.waitForSelector('#list .ex-card');
  eq('0s', await pg.locator('#list .ex-card .ex-b').evaluate((e) => getComputedStyle(e).transitionDuration.split(',')[0].trim()), 'prefers-reduced-motion: no transition');
  eq('0s', await pg.locator('#list .ex-card .ex-chev').first().evaluate((e) => getComputedStyle(e).transitionDuration.split(',')[0].trim()), 'chevron: no transition');
});

for (const W of [320, 400, 460]) {
  scenario('ui-explore: date field in the place form at ' + W + 'px, monospace: 8 formats x exact/approx/range x error/valid - no overlap, nothing wider than the field, no clipped input', async (pg) => {
    await pg.addStyleTag({ content: '#side * { font-family: monospace !important }' });
    await E(pg, (w) => (document.querySelector('aside').style.width = w + 'px'), W);
    await E(pg, async (id) => {
      await show(id);
      editPlace(cur);
    }, EREBUNI);
    await pg.waitForSelector('#detail .ex-pf');
    const res = await E(pg, () => {
      const ids = DF_FORMAT_GROUPS.flatMap(([, g]) => g),
        host = document.querySelector('#detail .ex-pf'),
        out = { combos: 0, errors: 0, bad: [], ids };
      const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
      for (const fmt of ids)
        for (const mode of ['exact', 'approx', 'range'])
          for (const state of ['valid', 'error']) {
            const node = fields.date({ fmt, mode, ts: '1500-03-21T00:00:00Z', ts_to: '1502-06-01T00:00:00Z' });
            host.prepend(node);
            if (state === 'error') {
              const all = [...node.querySelectorAll('[data-f]')].filter((e) => !e.hidden && e.tagName === 'INPUT'),
                y = all.find((e) => e.dataset.f === 'y') || all[0];
              y.value = y.dataset.f === 'y' ? '100000' : '10001'; // one digit more than the field allows
              node.dispatchEvent(new Event('input', { bubbles: true }));
              if (node.querySelector('[data-bind="preview"].text-error')) out.errors++;
            }
            out.combos++;
            const tag = `${fmt}/${mode}/${state}`,
              box = node.getBoundingClientRect(),
              parts = [['chip', node.querySelector('.ahm-fmt > summary')], ['preview', node.querySelector('[data-bind="preview"]:not(.text-error)')], ['message', node.querySelector('[data-bind="preview"].text-error')]]
                .concat([...node.querySelectorAll('.ahm-date-g input:not([type=radio]), .ahm-date-g select, .ahm-date-g .ahm-seg')].map((e) => ['field', e]))
                .filter(([, e]) => e && e.getClientRects().length && e.getBoundingClientRect().width && !(e.matches('[data-bind="preview"]') && !e.textContent));
            if (state === 'error' && node.querySelector('[data-bind="preview"].text-error')) {
              const m = node.querySelector('[data-bind="preview"].text-error'), cs = getComputedStyle(m), ch = node.querySelector('.ahm-fmt > summary').getBoundingClientRect();
              if (m.getBoundingClientRect().top < ch.bottom || parseFloat(cs.fontSize) !== 12 || cs.fontWeight !== '400') out.bad.push(tag + ': the message is not a small plain line under the group');
            }
            for (let i = 0; i < parts.length; i++) {
              const r = parts[i][1].getBoundingClientRect();
              if (r.right > box.right + 0.5 || r.left < box.left - 0.5) out.bad.push(`${tag}: ${parts[i][0]} wider than the field (${Math.round(r.left)}-${Math.round(r.right)} in ${Math.round(box.left)}-${Math.round(box.right)})`);
              if (/INPUT|SELECT/.test(parts[i][1].tagName) && parts[i][1].scrollWidth > parts[i][1].clientWidth + 1) out.bad.push(`${tag}: a ${parts[i][1].dataset.f} input is clipped`);
              for (let j = i + 1; j < parts.length; j++) if (hit(r, parts[j][1].getBoundingClientRect())) out.bad.push(`${tag}: ${parts[i][0]} overlaps ${parts[j][0]}`);
            }
            node.remove();
          }
      return out;
    });
    eq(8, res.ids.length, 'the 8 formats: ' + res.ids.join(','));
    eq(8 * 3 * 2, res.combos, 'matrix size');
    ok(res.errors >= 8 * 3, 'the error state shows a message in most combinations: ' + res.errors);
    eq([], res.bad.slice(0, 8), 'no overlap, nothing wider, nothing clipped at ' + W);
  });
}

// The two <details> menus (date format menu, language "+N" picker) are not top-layer: without anchor positioning they sit under their button.
scenario('ui-explore: with the anchor-positioning rules removed the format menu opens under its chip, inside the panel, on top', async (pg) => {
  await E(pg, async (id) => {
    await show(id);
    editPlace(cur);
  }, EREBUNI);
  await pg.waitForSelector('#detail .ex-pf .ahm-fmt');
  const removed = await E(pg, () => {
    let n = 0;
    for (const sh of document.styleSheets)
      try {
        for (let i = sh.cssRules.length - 1; i >= 0; i--) if (sh.cssRules[i].conditionText && /anchor-name|position-area/.test(sh.cssRules[i].conditionText)) (sh.deleteRule(i), n++);
      } catch (e) {
        /* a cross-origin sheet */
      }
    return n;
  });
  ok(removed >= 1, 'the @supports anchor rules were removed: ' + removed);
  await pg.locator('#detail .ex-pf .ahm-fmt > summary').first().click();
  const g = await E(pg, () => {
    const d = document.querySelector('#detail .ex-pf .ahm-fmt[open]'),
      s = d.querySelector('summary').getBoundingClientRect(),
      m = d.querySelector('.ahm-menu'),
      r = m.getBoundingClientRect(),
      it = m.querySelector('[data-fmt]').getBoundingClientRect(),
      top = document.elementFromPoint(it.left + it.width / 2, it.top + Math.min(it.height, 10) / 2),
      panel = document.getElementById('side').getBoundingClientRect();
    return { below: (r.top >= s.bottom - 1 && r.top - s.bottom < 40) || (r.bottom <= s.top + 1 && s.top - r.bottom < 40), x: r.left > 0 && r.top > 0, inPanel: r.left >= panel.left - 1 && r.right <= panel.right + 1, topmost: m.contains(top), popover: m.hasAttribute('popover'), pos: getComputedStyle(m).position };
  });
  ok(g.below && g.x, 'right next to the chip (under it, or above when it does not fit), not at the window corner: ' + JSON.stringify(g));
  ok(g.inPanel, 'inside the panel width');
  ok(g.topmost, 'the first item is the topmost element at its centre');
  ok(!g.popover && g.pos === 'absolute', 'not a top-layer popover; absolute: ' + g.pos);
  await pg.keyboard.press('Escape');
  await pg.mouse.click(5, 5);
  ok(await E(pg, () => !document.querySelector('#detail .ex-pf .ahm-fmt[open]')), 'Escape or an outside click closes it');
});

// s61, s62: other places (OpenStreetMap) - rows, searching, nothing found, service down; all from templates
scenario('ui-explore: Enter searches other places: rows with name and region, the credit and help lines; searching, nothing found and service-down states', async (pg) => {
  const answer = (body, status = 200, delay = 0) =>
    pg.route('**/nominatim.openstreetmap.org/**', async (r) => {
      if (delay) await new Promise((x) => setTimeout(x, delay));
      await r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    });
  await answer([{ display_name: 'Gyumri, Shirak Province, Armenia', lat: '40.79', lon: '43.84' }, { display_name: 'Gyumri Airport, Shirak, Armenia', lat: '40.75', lon: '43.86' }], 200, 400);
  await pg.fill('#q', 'Gyumri');
  await pg.press('#q', 'Enter');
  await pg.waitForSelector('#geo .ex-geobusy');
  ok(await pg.locator('#geo .ex-geohd').isVisible(), 'the caption is there while searching');
  eq('Searching…', (await pg.locator('#geo .ex-geobusy .ex-hint').textContent()).trim());
  await pg.waitForSelector('#geo .ex-geolist li');
  eq(2, await pg.locator('#geo .ex-geolist li').count(), 'a row per result');
  eq('Gyumri', (await pg.locator('#geo .ex-geolist li .ex-nm').first().textContent()).trim());
  eq('Shirak Province, Armenia', (await pg.locator('#geo .ex-geolist li .ex-dt').first().textContent()).trim());
  ok(/Nominatim/.test(await pg.locator('#geo .ex-credit').textContent()) && /Needs 3 or more letters/.test(await pg.locator('#geo .ex-help').textContent()), 'credit and help lines');
  eq('OTHER PLACES (OPENSTREETMAP)', (await pg.locator('#geo .ex-geohd').evaluate((e) => e.textContent.toUpperCase())).trim(), 'caption');
  ok((await pg.locator('#geo .ex-geolist li').first().evaluate((e) => e.getBoundingClientRect().height)) >= 56, 'row is 56px or more');
  await pg.press('#q', 'Escape');
  eq(0, await pg.locator('#geo > *').count(), 'Escape drops the results');
  await pg.unroute('**/nominatim.openstreetmap.org/**');
  await answer([]);
  await pg.fill('#q', 'Nowhereville');
  await pg.press('#q', 'Enter');
  await pg.waitForSelector('#geo .ex-geoempty');
  eq('No other places found.', (await pg.locator('#geo .ex-geoempty b').textContent()).trim());
  await pg.unroute('**/nominatim.openstreetmap.org/**');
  await answer({}, 500);
  await pg.fill('#q', 'Another place');
  await pg.press('#q', 'Enter');
  await pg.waitForSelector('#geo .ex-errb');
  eq('The search service is not available right now.', (await pg.locator('#geo .ex-errb').textContent()).trim());
});

// s63: the menu of a clicked point is a list of text rows built from templates (the map popup is a recording stand-in here)
scenario('ui-explore: the point menu lists the actions as 35px rows; without edit rights Add place is greyed with a lock and the reason; a disabled row does nothing', async (pg) => {
  const rows = (editor, loggedIn) =>
    E(pg, ([canEdit, li]) => {
      AHM_CONFIG.canEdit = canEdit;
      AHM_CONFIG.loggedIn = li;
      document.querySelectorAll('.ahm-menu-popup').forEach((e) => e.remove());
      const wrap = Object.assign(document.createElement('div'), { className: 'ahm-menu-popup' }),
        box = Object.assign(document.createElement('div'), { className: 'maplibregl-popup-content' });
      wrap.style.cssText = 'position:fixed;top:10px;left:10px;z-index:99999';
      wrap.append(box);
      document.body.append(wrap);
      window.__events = [];
      if (!window.__hooked) (window.__hooked = true), AHM.on('map:menu', (e) => window.__events.push(e.action));
      let pop;
      window.maplibregl.Popup = function () {
        pop = { setLngLat() { return this; }, setDOMContent(el) { box.replaceChildren(el); return this; }, addTo() { return this; }, on() {}, remove() {} };
        return pop;
      };
      pickPoint({ lon: 44.7, lat: 40.1, name: 'Garni' });
      const items = [...box.querySelectorAll('.ex-pmi')];
      return {
        title: box.querySelector('.ex-pmt').textContent,
        labels: items.map((b) => b.textContent.trim()),
        disabled: items.map((b) => b.disabled),
        icons: items.map((b) => b.querySelector('use').getAttribute('href')),
        h: items.map((b) => Math.round(b.getBoundingClientRect().height)),
        hint: box.querySelector('.ex-pmh').hidden ? '' : box.querySelector('.ex-pmh').textContent,
        titleFont: getComputedStyle(box.querySelector('.ex-pmt')).fontWeight + ' ' + getComputedStyle(box.querySelector('.ex-pmt')).fontSize,
      };
    }, [editor, loggedIn]);
  const ed = await rows(true, true);
  eq('Garni', ed.title);
  eq(['Add place here', 'Route from here', 'Route to here'], ed.labels, 'editor: three actions');
  eq([false, false, false], ed.disabled);
  ok(ed.h.every((h) => h >= 34 && h <= 36), 'rows are 35px high: ' + ed.h);
  eq('600 13px', ed.titleFont, 'title 13px 600');
  eq('', ed.hint, 'no hint for an editor');
  const vis = await rows(false, true);
  eq(['Route from here', 'Route to here', 'Add place here'], vis.labels, 'visitor: Add place last');
  eq([false, false, true], vis.disabled, 'Add place is disabled');
  eq('#ex-lock', vis.icons[2], 'with a lock');
  eq('Adding places is limited to administrators.', vis.hint);
  await pg.locator('.ex-pmi:disabled').last().click({ force: true });
  eq([], await E(pg, () => window.__events), 'a disabled row emits nothing');
  await pg.locator('.ex-pmi[data-id="from"]').click();
  eq(['from'], await E(pg, () => window.__events), 'a row emits its action');
});

// forced monospace, filters panel (with the language picker open) and place form: nothing sticks out, is cut or overlaps
for (const W of [320, 400, 460]) {
  scenario('ui-explore: with a monospace font at ' + W + 'px the filters panel, the language picker and the place form do not overflow, get cut or overlap', async (pg) => {
    await pg.addStyleTag({ content: '#side * { font-family: monospace !important }' });
    await E(pg, (w) => (document.querySelector('aside').style.width = w + 'px'), W);
    const check = (scope) =>
      E(pg, (sc) => {
        const root = document.querySelector(sc),
          rr = root.getBoundingClientRect(),
          out = [],
          els = [...root.querySelectorAll('button, input:not([type=radio]):not([type=checkbox]), select, label, .ex-chip, .ahm-pill, summary, .ex-sec, p, .ex-fchip')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().width && !e.closest('.ahm-menu, .dropdown-content') && !/(^| )sr( |$)/.test(e.className) && !e.matches('.df-mode, .df-fmt, .df-fmtbtn *') && !(e.closest('details:not([open])') && !e.matches('summary') && e.parentElement.closest('details:not([open])') !== null && e.closest('summary') === null));
        for (const e of els) {
          const r = e.getBoundingClientRect();
          if (r.right > rr.right + 1 || r.left < rr.left - 1) out.push(sc + ' ' + (e.className || e.tagName) + ' sticks out ' + Math.round(r.left) + '-' + Math.round(r.right) + ' in ' + Math.round(rr.left) + '-' + Math.round(rr.right));
          if (/INPUT|SELECT/.test(e.tagName) && e.scrollWidth > e.clientWidth + 1) out.push(sc + ' ' + e.tagName + ' ' + (e.dataset.f || e.className) + ' is cut');
        }
        const leaf = els.filter((e) => !els.some((o) => o !== e && (e.contains(o) || o.contains(e))));
        for (let i = 0; i < leaf.length; i++)
          for (let j = i + 1; j < leaf.length; j++) {
            const a = leaf[i].getBoundingClientRect(), b = leaf[j].getBoundingClientRect();
            if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) out.push(sc + ' overlap: ' + (leaf[i].textContent.trim().slice(0, 8) || leaf[i].className) + ' ' + [a.left, a.right, a.top, a.bottom].map(Math.round) + ' / ' + (leaf[j].textContent.trim().slice(0, 8) || leaf[j].className) + ' ' + [b.left, b.right, b.top, b.bottom].map(Math.round));
          }
        return out;
      }, scope);
    // two or fewer languages beyond the chips are shown as chips: three more make the "+N" picker appear
    await pg.evaluate(() => { for (const c of ['qa', 'qb', 'qc']) document.querySelector('#lang').append(new Option(c, c)); exLangBuild(); });
    await pg.click('#fbtn');
    await pg.waitForSelector('#fpanel:not([hidden])');
    eq([], await check('#fpanel'), 'filters panel at ' + W);
    const more = pg.locator('#langFilter .ahm-more > summary');
    if (await more.count()) {
      await more.click();
      const m = await E(pg, () => {
        const d = document.querySelector('#langFilter .ahm-more .dropdown-content'),
          r = d.getBoundingClientRect(),
          s = document.getElementById('side').getBoundingClientRect();
        return { inside: r.left >= s.left - 1 && r.right <= s.right + 1, w: r.width };
      });
      ok(m.inside, 'the picker stays inside the panel at ' + W + ' (width ' + m.w + ')');
      await more.click();
    }
    await pg.click('#fbtn');
    await E(pg, async (id) => {
      await show(id);
      editPlace(cur);
    }, EREBUNI);
    await pg.waitForSelector('#detail .ex-pf');
    eq([], await check('#detail .ex-pf'), 'place form at ' + W);
  });
}

// Owner report: every "+N" picker opened in the right corner (one shared anchor-name) and the form was cut at the bottom.
for (const W of [400, 500]) {
  scenario('ui-explore: at ' + W + 'px each "+N" picker and format menu opens under its own control, and the whole edit form can be scrolled to', async (pg) => {
    await pg.addStyleTag({ content: '#side * { font-family: monospace !important; font-size: 17px }' });
    await E(pg, (w) => (document.querySelector('aside').style.width = w + 'px'), W);
    await E(pg, async (id) => {
      await show(id);
      editPlace(cur);
    }, EREBUNI);
    await pg.waitForSelector('#detail .ex-pf');
    const pickers = await E(pg, () => [...document.querySelectorAll('#detail .ex-pf .ahm-more > summary')].filter((e) => e.getClientRects().length).length);
    ok(pickers >= 1, 'at least one "+N" picker at this width: ' + pickers);
    for (let i = 0; i < pickers; i++) {
      const vis = () => [...document.querySelectorAll('#detail .ex-pf .ahm-more > summary')].filter((x) => x.getClientRects().length)[i];
      const snap = () => E(pg, (n) => {
        const sum = [...document.querySelectorAll('#detail .ex-pf .ahm-more > summary')].filter((x) => x.getClientRects().length)[n],
          row = sum.closest('.ahm-pills'),
          after = row.closest('[data-cert], [data-type], .ahm-name') || row;
        return { pills: [...row.querySelectorAll('.ahm-pill')].filter((x) => x.getClientRects().length).length, label: sum.textContent.trim(), rowH: Math.round(row.getBoundingClientRect().height), nextTop: Math.round((after.nextElementSibling || after).getBoundingClientRect().top) };
      }, i);
      await E(pg, (n) => { const e = [...document.querySelectorAll('#detail .ex-pf .ahm-more > summary')].filter((x) => x.getClientRects().length)[n]; e.scrollIntoView({ block: 'center' }); }, i);
      const before = await snap();
      await E(pg, (n) => [...document.querySelectorAll('#detail .ex-pf .ahm-more > summary')].filter((x) => x.getClientRects().length)[n].click(), i);
      await pg.waitForTimeout(350); // the daisyUI dropdown scales in: measure after it
      eq(before, await snap(), 'picker ' + i + ': opening it moves nothing (same pills, same "+N", same height, the next block does not move)');
      const g = await E(pg, (n) => {
        const sum = [...document.querySelectorAll('#detail .ex-pf .ahm-more > summary')].filter((x) => x.getClientRects().length)[n],
          d = sum.parentElement.querySelector('.dropdown-content'),
          a = sum.getBoundingClientRect(),
          r = d.getBoundingClientRect(),
          row = sum.closest('.ahm-pills').getBoundingClientRect(),
          card = d.closest('.ex-card').getBoundingClientRect(),
          side = document.getElementById('side').getBoundingClientRect(),
          items = [...d.querySelectorAll('li')].filter((x) => x.getClientRects().length),
          seen = items.every((li) => {
            const lr = li.querySelector('label').getBoundingClientRect(),
              t = document.elementFromPoint(lr.left + 14, lr.top + lr.height / 2);
            return lr.left >= r.left - 1 && lr.right <= r.right + 1 && d.contains(t);
          });
        // next to its own chip: under it, or above it when it does not fit under it (the pinned bar would hide it)
      return { under: (r.top >= a.bottom - 1 && r.top - a.bottom < 24) || (r.bottom <= a.top + 1 && a.top - r.bottom < 24), a: [a.top, a.bottom], r: [r.top, r.bottom], inside: r.left >= side.left - 1 && r.right <= side.right + 1 && r.left >= row.left - 1 && r.right <= row.right + 1 && r.right <= card.right - 1, items: items.length, seen, w: Math.round(r.width) };
      }, i);
      ok(g.under && g.inside && g.w > 100 && g.w <= 340, 'picker ' + i + ' is under its own pill and inside its row, the panel and the card: ' + JSON.stringify(g));
      ok(g.items >= 1 && g.seen, 'every item of picker ' + i + ' is fully inside the list and on top (radio and text visible)');
      await E(pg, (n) => [...document.querySelectorAll('#detail .ex-pf .ahm-more > summary')].filter((x) => x.getClientRects().length)[n].click(), i);
    }
    // the second date field's menu opens under the second chip
    const chips = pg.locator('#detail .ex-pf .ahm-date > .ahm-fmt > summary');
    const n = await chips.count();
    ok(n >= 2, 'two date fields (began, ended)');
    await chips.nth(1).evaluate((e) => (e.scrollIntoView({ block: 'center' }), e.click()));
    await pg.waitForTimeout(300); // the menu may flip above its chip after it opens (kit.js fitMenu)
    const f = await E(pg, () => {
      const d = document.querySelectorAll('#detail .ex-pf .ahm-date > .ahm-fmt')[1],
        a = d.querySelector('summary').getBoundingClientRect(),
        r = d.querySelector('.ahm-menu').getBoundingClientRect(),
        side = document.getElementById('side').getBoundingClientRect();
      // next to its own chip: under it, or above it when it does not fit under it (the pinned bar would hide it)
      return { under: (r.top >= a.bottom - 1 && r.top - a.bottom < 24) || (r.bottom <= a.top + 1 && a.top - r.bottom < 24), inside: r.left >= side.left - 1 && r.right <= side.right + 1 };
    });
    ok(f.under && f.inside, 'the format menu of the second field is next to its chip (under, or above when it does not fit): ' + JSON.stringify(f));
    await pg.keyboard.press('Escape');
    // nothing of the form is cut: the card is as tall as its form, and the panel scrolls to the last field above the Save bar
    const sc = await E(pg, async () => {
      const d = document.getElementById('detail'),
        card = d.querySelector('.ex-card'),
        bar = d.querySelector('.ahm-pin');
      d.scrollTop = 99999;
      await new Promise((r) => setTimeout(r, 100));
      const last = d.querySelector('.ex-pf').lastElementChild.getBoundingClientRect();
      return { cut: card.scrollHeight > card.clientHeight + 2, lastAboveBar: last.bottom <= bar.getBoundingClientRect().top + 1 };
    });
    ok(!sc.cut, 'the card is not clipped');
    ok(sc.lastAboveBar, 'the last field is reachable above the Save bar');
  });
}

// end to end on the dev server: add a place from the form, then edit it; nothing throws, the card shows what was saved
scenario('ui-explore: new place from the sidebar form and edit it (real dev server), with a monospace font at 400px', async (pg) => {
  await pg.addStyleTag({ content: '#side * { font-family: monospace !important }' });
  await E(pg, () => (document.querySelector('aside').style.width = '400px'));
  await E(pg, () => newPlace({ lat: 40.1, lon: 44.5, name: '' }));
  await pg.waitForSelector('#detail .ex-pf');
  await pg.fill('#detail .ahm-name [data-value=name]', 'Testgrad');
  await E(pg, () => {
    const c = document.querySelector('#detail [data-cert] .ahm-pills') || document.querySelector('#detail .ex-pf [data-cert]');
    const b = [...document.querySelectorAll('#detail .ex-pf [data-cert] button, #detail .ex-pf [data-cert] label')].find((x) => /Approximate/.test(x.textContent));
    if (b) b.click();
    else if (c && c._set) c._set('approximate');
  });
  await pg.fill('#detail [data-f=radius]', '5000');
  const save = pg.waitForResponse((r) => r.request().method() === 'POST' && /place/.test(r.request().postData() || ''));
  await pg.click('#detail [data-act=save]');
  const resp = await save;
  ok(resp.status() < 400, 'the new place saved: HTTP ' + resp.status());
  await pg.waitForSelector('#list .ex-card, #detail .ex-card');
  ok(/Testgrad/.test(await pg.locator('.ex-card .ex-nm').first().textContent()), 'the card shows the new name');
  // edit it
  await pg.locator('.ex-card [data-ex="edit"]').first().click();
  await pg.waitForSelector('#detail .ex-pf');
  await pg.fill('#detail .ahm-name [data-value=name]', 'Testgrad II');
  const save2 = pg.waitForResponse((r) => r.request().method() === 'POST' && /place/.test(r.request().postData() || ''));
  await pg.click('#detail [data-act=save]');
  ok((await save2).status() < 400, 'the edit saved');
  await pg.waitForFunction(() => /Testgrad II/.test(document.querySelector('.ex-card .ex-nm')?.textContent || ''));
  ok(await E(pg, () => !document.querySelector('#detail .ex-pf')), 'the form closed after saving');
});

// ---- places.js behaviour pinned before its simplification (refactor/simplify-sidebar): these tests pass on the code before and after ----
const EID = EREBUNI;
const SRC1 = '5a0c0001-0000-4000-8000-000000000001';
const SRC2 = '5a0c0002-0000-4000-8000-000000000002';
/** Wraps the AHM.map commands that places.js calls and records their arguments in window.__calls. */
const recordMap = (pg) =>
  E(pg, () => {
    window.__calls = [];
    for (const k of ['setFeatures', 'showMenu', 'setPick', 'hideMenu', 'focusPlace', 'fitTo']) {
      const o = AHM.map[k];
      AHM.map[k] = (...a) => (window.__calls.push([k, JSON.parse(JSON.stringify(a))]), o(...a));
    }
    update();
  });
/** Rows, count line, badge, active chips and the features sent to the map: the visible result of the filters. */
const listState = () => {
  const fc = [...window.__calls].reverse().find((c) => c[0] === 'setFeatures')[1][0];
  const f = document.getElementById('fcount');
  return {
    rows: [...document.querySelectorAll('#list > li')].map((li) => li.querySelector('.ex-nm')?.textContent.trim() ?? ''),
    count: document.getElementById('count').textContent,
    badge: f.hidden ? '' : f.textContent,
    active: [...document.querySelectorAll('#fActive .ex-chip')].map((c) => c.textContent.trim()),
    features: fc.features.map((x) => x.properties.name),
  };
};
const ALL = ['Ani', 'Artashat', 'Dvin', 'Erebuni', 'Garni', 'Kars', 'Teishebaini', 'Tushpa', 'Vagharshapat', 'Van'];
const typeIn = ([id, v]) => {
  const el = document.getElementById(id);
  el.value = v;
  el.dispatchEvent(new Event('input', { bubbles: true }));
};

scenario('ui-explore: places - the list, the count line and the features sent to the map follow type, search, language and evidence filters', async (pg) => {
  await recordMap(pg);
  await pg.locator('#fbtn').click();
  const S = (f) => E(pg, f);
  eq({ rows: ALL, count: '10 places', badge: '', active: [], features: ALL }, await S(listState), 'all places at the start');
  eq(
    { type: 'Feature', geometry: { type: 'Point', coordinates: [43.5719, 40.5075] }, properties: { id: 'f1aec2d0-dde4-57b5-8138-af2bb2cee639', name: 'Ani', type: 'City', type_code: 'city', dates: 'c. 961 – c. 1319', halo: '', certainty: '', radius_m: 0, faded: false } },
    await E(pg, () => [...window.__calls].reverse().find((c) => c[0] === 'setFeatures')[1][0].features[0]),
    'the first feature of the map',
  );
  eq(
    [['city', 'City5', false], ['fortress', 'Fortress3', false], ['settlement', 'Settlement1', false], ['temple', 'Temple1', false]],
    await E(pg, () => [...document.querySelectorAll('#typeChips [data-t]')].map((b) => [b.dataset.t, b.textContent.trim().replace(/\s+/g, ' '), b.classList.contains('on')])),
    'type chips: sorted by label, with counts',
  );
  // a type chip toggles on and off
  await pg.locator('#typeChips [data-t="fortress"]').click();
  eq({ rows: ['Erebuni', 'Teishebaini', 'Tushpa'], count: '3 of 10 places', badge: '1', active: ['Fortress'], features: ['Erebuni', 'Teishebaini', 'Tushpa'] }, await S(listState), 'one type');
  await pg.locator('#typeChips [data-t="fortress"]').click();
  eq({ rows: ALL, count: '10 places', badge: '', active: [], features: ALL }, await S(listState), 'the type off again');
  // search by another name of a place, and by the text of a note
  await E(pg, typeIn, ['q', 'Van Kalesi']);
  eq({ rows: ['Tushpa'], count: '1 of 10 places', badge: '', active: [], features: ['Tushpa'] }, await S(listState), 'search by an old name');
  // Known, kept as is: the row template has data-also but kit.fill fills data-bind=also, so "also called ..." is shown empty (follow-up item).
  eq([false, ''], await E(pg, () => [document.querySelector('#list > li [data-also]').hidden, document.querySelector('#list > li [data-also]').textContent]), 'the row shows the "also called" line (empty today)');
  await E(pg, typeIn, ['q', 'Fortress-city']);
  eq(['Teishebaini'], (await S(listState)).rows, 'search by the text of a note');
  eq(['Urartian <mark>fortress-city</mark> of the 7th century BCE, built under Rusa II and excavated at the Karm…'], await E(pg, () => [...document.querySelectorAll('#list [data-hit]')].filter((e) => !e.hidden).map((e) => e.innerHTML)), 'the note snippet marks the found text');
  await E(pg, typeIn, ['q', '']);
  // the language: #lang drives the chips; a language shows names in it and counts as a filter
  await E(pg, typeIn, ['lang', 'ru']);
  eq(
    { rows: ['Ани', 'Artashat', 'Двин', 'Эребуни', 'Гарни', 'Карс', 'Тейшебаини', 'Вагаршапат', 'Ван'], count: '9 of 10 places', badge: '1', active: ['Russian'], features: ['Ани', 'Artashat', 'Двин', 'Эребуни', 'Гарни', 'Карс', 'Тейшебаини', 'Вагаршапат', 'Ван'] },
    await S(listState),
    'language ru',
  );
  eq(['ru'], await E(pg, () => exLangNode.selected()), 'the language chips follow #lang');
  eq(['', 'en', 'hy', 'la', 'ru', 'tr', 'xur'], await E(pg, () => [...document.getElementById('lang').options].map((o) => o.value)), 'the languages of the places and notes, sorted');
  await E(pg, () => exReset());
  eq({ rows: ALL, count: '10 places', badge: '', active: [], features: ALL }, await S(listState), 'Reset clears the language');
  eq({ v: '', sel: [] }, await E(pg, () => ({ v: document.getElementById('lang').value, sel: exLangNode.selected() })), 'and its chips');
  // certainty and sources: no place of the dev data has them, so two get them here
  await E(pg, ([a, b]) => {
    places[0].certainty = 'approximate';
    places[0].radius_m = 2500;
    places[0].sources = [a];
    places[1].certainty = 'exact';
    places[1].sources = [a, b];
    fillTypes();
  }, [SRC1, SRC2]);
  eq([['exact', 'Exact1'], ['approximate', 'Approximate1'], ['disputed', 'Disputed0']], await E(pg, () => [...document.querySelectorAll('#certChips [data-cert]')].map((b) => [b.dataset.cert, b.textContent.trim().replace(/\s+/g, ' ')])), 'certainty chips with counts');
  eq(
    [[SRC1, 'Strabo, Geography2', 'Strabo, Geographica, book 11 (Caucasus, Albania, Iberia, Armenia)'], [SRC2, 'Movses Khorenatsi, History of the Armenians1', "Movses Khorenatsi, Patmut'iwn Hayots'"]],
    await E(pg, () => [...document.querySelectorAll('#srcChips [data-src]')].map((b) => [b.dataset.src, b.textContent.trim().replace(/\s+/g, ' '), b.title])),
    'source chips: only used sources, citation as tooltip',
  );
  await pg.locator('#certChips [data-cert="approximate"]').click();
  eq({ rows: ['Tushpa'], count: '1 of 10 places', badge: '1', active: ['Approximate'], features: ['Tushpa'] }, await S(listState), 'one certainty');
  await pg.locator('#certChips [data-cert="approximate"]').click();
  await pg.locator(`#srcChips [data-src="${SRC2}"]`).click();
  eq({ rows: ['Erebuni'], count: '1 of 10 places', badge: '1', active: ['Movses Khorenatsi, History of the Armenians'], features: ['Erebuni'] }, await S(listState), 'one source');
  await pg.locator('#fActive [data-clear]').click();
  eq({ rows: ALL, count: '10 places', badge: '', active: [], features: ALL }, await S(listState), 'the active chip removes the filter');
  await pg.locator('#typeChips [data-t="city"]').click();
  await pg.locator('#certChips [data-cert="exact"]').click();
  await pg.locator(`#srcChips [data-src="${SRC1}"]`).click();
  eq(3, (await S(listState)).active.length, 'a type, a certainty and a source are on');
  await E(pg, () => exReset());
  eq({ rows: ALL, count: '10 places', badge: '', active: [], features: ALL }, await S(listState), 'Reset clears types, certainty and sources');
  eq({ certainty: 'approximate', radius_m: 2500 }, await E(pg, () => (document.getElementById('fit').click(), { certainty: [...window.__calls].reverse().find((c) => c[0] === 'setFeatures')[1][0].features.find((f) => f.properties.name === 'Tushpa').properties.certainty, radius_m: [...window.__calls].reverse().find((c) => c[0] === 'setFeatures')[1][0].features.find((f) => f.properties.name === 'Tushpa').properties.radius_m })), 'the map gets certainty and radius');
  eq(10, await E(pg, () => window.__calls.filter((c) => c[0] === 'fitTo').pop()[1][0].length), 'Fit sends the points of the shown places');
});

scenario('ui-explore: places - the card: header, names, certainty, sources, hash, modes, a filtered-out open place, close, and the visitor lock', async (pg) => {
  await recordMap(pg);
  await E(pg, ([id, a, b]) => {
    const p = places.find((x) => x.id === id);
    p.certainty = 'approximate';
    p.radius_m = 2500;
    p.sources = [a, b];
    sources.find((s) => s.id === a).url = 'https://example.org/strabo';
    sources.find((s) => s.id === b).url = 'javascript:alert(1)';
    update();
  }, [EID, SRC1, SRC2]);
  await pg.locator('#fbtn').click();
  await pg.locator(`#list li[data-id="${EID}"]`).click();
  await pg.waitForSelector('#list li.ex-open .ex-card[data-mode="inline"]');
  const card = await E(pg, () => {
    const c = ex.card,
      txt = (sel) => [...c.querySelectorAll(sel)].map((e) => e.textContent.trim().replace(/\s+/g, ' '));
    return {
      hash: location.hash,
      selected: AHM.state.get('selected'),
      header: txt('.ex-h'),
      names: txt('[data-names] *'),
      cert: [c.querySelector('[data-cert]').hidden, c.querySelector('[data-cert]').textContent],
      srcs: [...c.querySelectorAll('[data-srclist] > *')].map((e) => [e.tagName, e.textContent, e.getAttribute('href'), e.getAttribute('target'), e.getAttribute('rel'), e.title]),
      srcText: c.querySelector('[data-srclist]').textContent,
      layers: txt('[data-layers]'),
      routes: [c.querySelectorAll('[data-rtchips] > *').length, c.querySelector('[data-noroute]').hidden],
      notes: txt('[data-notes] [data-note] h4, [data-notes] .ex-note .ex-nt'),
      noNotes: c.querySelector('[data-nonotes]').hidden,
      scope: c.querySelector('[data-scope]').hidden,
      lock: c.querySelector('[data-lock]').hidden,
      row: document.querySelector('#list li.on').className,
    };
  });
  eq(
    {
      hash: '#place-' + EID,
      selected: EID,
      header: ['Erebunic. 782 BCE – c. 600 BCE 2'],
      names: ['Էրեբունիhy', 'Էրեբունի', 'hy', 'Erebunien', 'Erebuni', 'en', 'Эребуниru', 'Эребуни', 'ru'],
      cert: [false, 'Certainty: Approximate, about 2.5 km'],
      srcs: [
        ['A', 'Strabo, Geography', 'https://example.org/strabo', '_blank', 'noopener noreferrer', 'Strabo, Geographica, book 11 (Caucasus, Albania, Iberia, Armenia)'],
        ['SPAN', 'Movses Khorenatsi, History of the Armenians', null, null, null, "Movses Khorenatsi, Patmut'iwn Hayots'"],
      ],
      srcText: 'Strabo, Geography; Movses Khorenatsi, History of the Armenians',
      layers: ['LayersUrartian fortressesNot in any layer.Add to a layerNo other layers.'],
      routes: [0, false],
      notes: ['Foundation', 'Предшественник Еревана'],
      noNotes: true,
      scope: true,
      lock: true,
      row: 'on ex-open',
    },
    card,
    'the inline card',
  );
  // the size button cycles inline -> dock -> full -> dock -> full; the choice is kept in localStorage
  const modes = [];
  for (let i = 0; i < 4; i++) {
    await pg.locator('.ex-card [data-ex="size"]:visible').click();
    modes.push(await E(pg, () => [ex.mode, localStorage.getItem('ahm-dock-max'), document.body.classList.contains('ex-full'), document.getElementById('dock').classList.contains('max'), document.getElementById('detail').hidden, ex.card.dataset.mode]));
  }
  eq([['dock', '0', false, false, false, 'dock'], ['full', '1', true, true, false, 'full'], ['dock', '0', false, false, false, 'dock'], ['full', '1', true, true, false, 'full']], modes, 'the modes');
  // a place that the filters hide keeps its row at the top of the list
  await E(pg, () => document.querySelector('#typeChips [data-t="city"]').click());
  eq([EID, 'f1aec2d0-dde4-57b5-8138-af2bb2cee639'], await E(pg, () => [...document.querySelectorAll('#list > li')].slice(0, 2).map((l) => l.dataset.id)), 'the open place first, then the filtered list');
  eq('ex-row on sel', await E(pg, () => document.querySelector('#list > li').className), 'its row is marked');
  await E(pg, () => document.querySelector('#typeChips [data-t="city"]').click());
  // close
  await pg.locator('.ex-card [data-ex="close"]:visible').click();
  eq({ cur: null, card: null, data: null, mode: 'inline', hash: '', selected: null, detailHidden: true, on: 0, full: false }, await E(pg, () => ({ cur, card: ex.card, data: ex.data, mode: ex.mode, hash: location.hash, selected: AHM.state.get('selected'), detailHidden: document.getElementById('detail').hidden, on: document.querySelectorAll('#list li.on').length, full: document.body.classList.contains('ex-full') })), 'closing the card');
  // a visitor: no edit buttons, the lock line asks to log in, or says it is limited
  const lock = await E(pg, async ([id]) => {
    AHM_CONFIG.canEdit = false;
    AHM_CONFIG.loggedIn = false;
    AHM_CONFIG.loginUrl = '/login?x=1';
    await show(id);
    const c = ex.card,
      out = { out: [c.querySelector('[data-lock]').hidden, c.querySelector('[data-lockmsg]').textContent, [...c.querySelectorAll('[data-lockmsg] a')].map((a) => [a.textContent, a.getAttribute('href')]), [...c.querySelectorAll('[data-can]')].map((e) => e.hidden)] };
    AHM_CONFIG.loggedIn = true;
    await show(id);
    out.in = ex.card.querySelector('[data-lockmsg]').textContent;
    return out;
  }, [EID]);
  eq({ out: [false, 'Adding places and notes is limited to administrators. Log in', [['Log in', '/login?x=1']], [true, true, true, true]], in: 'Adding places and notes is limited to administrators.' }, lock, 'the visitor lock line');
});

scenario('ui-explore: places - the point menu, its close, and a double click on a row', async (pg) => {
  await recordMap(pg);
  const calls = (names) => E(pg, (n) => window.__calls.filter((c) => n.includes(c[0])), names);
  // a visitor who is logged in: add place is greyed, last, with the reason
  await E(pg, () => {
    AHM_CONFIG.canEdit = false;
    AHM_CONFIG.loggedIn = true;
    window.__calls = [];
    pickPoint({ lon: 44.1, lat: 40.2 });
  });
  eq(
    [
      ['showMenu', [{ lon: 44.1, lat: 40.2 }, [{ id: 'from', icon: 'route-from', label: 'Route from here' }, { id: 'to', icon: 'route-to', label: 'Route to here' }, { id: 'add', icon: 'lock', label: 'Add place here', disabled: true }], 'Selected point', 'Adding places is limited to administrators.']],
      ['setPick', [{ lon: 44.1, lat: 40.2 }]],
    ],
    await calls(['showMenu', 'setPick']),
    'the menu of a visitor',
  );
  // an administrator, on a point inside a border: the border first, then add, from, to
  const shapeId = await E(pg, () => {
    AHM_CONFIG.canEdit = true;
    window.__calls = [];
    pickPoint({ lon: 44.1, lat: 40.2, name: 'Spot', shapes: [{ id: shapes[0].id }] });
    return shapes[0].id;
  });
  const menu = (await calls(['showMenu']))[0][1];
  eq(['border', 'add', 'from', 'to'], menu[1].map((a) => a.id), 'the menu of an administrator');
  eq(['Open border: Urartu (schematic example)', 'Add place here', 'Route from here', 'Route to here'], menu[1].map((a) => a.label));
  eq(['Spot', ''], [menu[2], menu[3]], 'title and hint');
  ok(shapeId, 'the point is in a border');
  // closing the menu drops the pin (every close calls setPick(null), also when there is no pick)
  await E(pg, () => {
    window.__calls = [];
    AHM.emit('map:menu-close');
    AHM.emit('map:menu-close');
  });
  eq([['setPick', [null]], ['setPick', [null]]], await calls(['setPick']), 'the pin is cleared on each close');
  eq(null, await E(pg, () => pick), 'no pick any more');
  // "add" goes to newPlace, every other action to act, both with the picked point
  const routed = await E(pg, () => {
    const got = [],
      keep = [window.newPlace, window.act];
    window.newPlace = (p) => got.push(['newPlace', p]);
    window.act = (a, p) => got.push(['act', a, p]);
    pickPoint({ lon: 44.1, lat: 40.2 });
    AHM.emit('map:menu', { action: 'add' });
    AHM.emit('map:menu', { action: 'from' });
    [window.newPlace, window.act] = keep;
    return got;
  });
  eq([['newPlace', { lon: 44.1, lat: 40.2 }], ['act', 'from', { lon: 44.1, lat: 40.2 }]], routed, 'the menu actions');
  eq(true, await E(pg, () => typeof pick === 'object' && pick !== null), 'the pick stays after an action');
  // the dialog closing drops the pin
  await E(pg, () => {
    window.__calls = [];
    document.getElementById('dlg').dispatchEvent(new Event('close'));
  });
  eq([[ 'setPick', [null] ]], await calls(['setPick']), 'the dialog close clears the pin');
  eq(null, await E(pg, () => pick), 'and the pick');
  // a double click on a row opens the place and moves the map to it
  await E(pg, (id) => {
    closeDetail();
    window.__calls = [];
    document.querySelector(`#list li[data-id="${id}"]`).dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  }, EID);
  await pg.waitForSelector('#list li.ex-open');
  eq([['focusPlace', [EID]]], await calls(['focusPlace']), 'the map is moved to the place');
  eq(EID, await E(pg, () => cur.id), 'and its card is open');
});

// ---- pinned before places.js and routes.js shared the route finder shortcut, and actions.js the new-place seed (refactor/simplify-sidebar) ----
scenario('ui-explore: places - "Find a path" of the card and the shortcut [data-rtfrom] open the route finder with the start of the place', async (pg) => {
  const state = () =>
    E(pg, () => ({ tab: curTab, finder: document.getElementById('rtFinder').open, from: document.getElementById('rtFrom').value, open: rts.open }));
  const start = await E(pg, (id) => [...rtKeys()].find(([, pid]) => pid === id)[0], EID);
  ok(start, 'the finder knows the place');
  await pg.locator(`#list li[data-id="${EID}"]`).click();
  await pg.waitForSelector('#list li.ex-open .ex-card');
  await E(pg, () => (rts.open = 'x')); // a route that is open must be closed by the shortcut
  await E(pg, () => document.querySelector('.ex-card [data-ex="findpath"]').click());
  eq({ tab: 'routes', finder: true, from: start, open: null }, await state(), 'the button of the card');
  // the shortcut of #detail: another place, and a start that the finder does not know stays empty
  await E(pg, () => {
    tab('explore');
    document.getElementById('rtFinder').open = false;
    document.getElementById('rtFrom').value = 'old';
    rts.open = 'x';
    const b = document.createElement('button');
    b.dataset.rtfrom = 'no-such-place';
    document.getElementById('detail').append(b);
    b.click();
  });
  eq({ tab: 'routes', finder: true, from: '', open: null }, await state(), 'the shortcut of #detail with an unknown place');
});

scenario('ui-explore: places - "Add place here" opens the new-place form with the point, type settlement and the name in the language of the filter', async (pg) => {
  const form = () =>
    E(pg, () => ({
      lat: document.querySelector('[data-f=lat]').value,
      lon: document.querySelector('[data-f=lon]').value,
      type: document.querySelector('[data-type] .ahm-pills').dataset.value,
      names: fields.readNames(document.querySelector('[data-names]')).map((n) => [n.lang, n.name]),
      full: document.body.classList.contains('ex-full'),
    }));
  await E(pg, () => {
    AHM_CONFIG.canEdit = true;
    pickPoint({ lon: 44.1, lat: 40.2, name: 'Spot' });
    AHM.emit('map:menu', { action: 'add' });
  });
  eq({ lat: '40.200000', lon: '44.100000', type: 'settlement', names: [['en', 'Spot']], full: true }, await form(), 'the form of the picked point');
  await E(pg, () => {
    document.querySelector('.ex-form [data-act="cancel"], [data-act="cancel"]').click();
    document.getElementById('lang').value = 'ru';
    pickPoint({ lon: 44.3, lat: 40.4, name: 'Тест' });
    AHM.emit('map:menu', { action: 'add' });
  });
  eq({ lat: '40.400000', lon: '44.300000', type: 'settlement', names: [['ru', 'Тест']], full: true }, await form(), 'the second point, filter language ru');
});

// ---- the resizable side panel and the details dock (sidebar/layout.js): keyboard, mouse, limits, memory, reset, phone layout ----
const sideWidth = (pg) => E(pg, () => Math.round(document.querySelector('#side').getBoundingClientRect().width));
const lsGet = (pg, k) => E(pg, (k) => localStorage.getItem(k), k);
const reloadPage = async (pg) => {
  await pg.reload();
  await pg.waitForSelector('#resizer', { state: 'attached' });
  await pg.waitForTimeout(800);
};

scenario('ui-explore: panel size: the side panel: arrows nudge by 20 px, stay within 280..720, the size is remembered after a reload, double-click resets', async (pg) => {
  await pg.setViewportSize({ width: 1280, height: 800 });
  await reloadPage(pg);
  await pg.evaluate(() => tab('explore'));
  eq(380, await sideWidth(pg), 'the default width');
  eq(null, await lsGet(pg, 'ahm-side-w'), 'nothing remembered before the first change');
  await pg.focus('#resizer');
  await pg.keyboard.press('ArrowRight');
  eq(400, await sideWidth(pg), 'ArrowRight +20');
  eq('400', await lsGet(pg, 'ahm-side-w'));
  await pg.keyboard.press('ArrowLeft');
  await pg.keyboard.press('ArrowLeft');
  eq(360, await sideWidth(pg), 'ArrowLeft -20 twice');
  await pg.keyboard.press('Home'); // not a resize key: nothing happens
  eq(360, await sideWidth(pg), 'other keys do nothing');
  for (let i = 0; i < 12; i++) await pg.keyboard.press('ArrowLeft');
  eq(280, await sideWidth(pg), 'the lower limit');
  eq('280', await lsGet(pg, 'ahm-side-w'), 'the clamped value is what is remembered');
  for (let i = 0; i < 30; i++) await pg.keyboard.press('ArrowRight');
  eq(720, await sideWidth(pg), 'the upper limit');
  await reloadPage(pg);
  eq(720, await sideWidth(pg), 'remembered after a reload');
  await pg.dblclick('#resizer');
  eq(380, await sideWidth(pg), 'double-click: the default again');
  eq(null, await lsGet(pg, 'ahm-side-w'), 'and nothing is remembered');
  await reloadPage(pg);
  eq(380, await sideWidth(pg), 'the default after a reload');
});

scenario('ui-explore: panel size: the side panel: dragging the edge with the mouse sets the width and it is remembered; a narrow window caps it', async (pg) => {
  await pg.setViewportSize({ width: 800, height: 700 });
  await reloadPage(pg);
  await pg.evaluate(() => tab('explore'));
  const box = await pg.locator('#resizer').boundingBox();
  const y = box.y + box.height / 2;
  await pg.mouse.move(box.x + box.width / 2, y);
  await pg.mouse.down();
  await pg.mouse.move(500, y, { steps: 4 });
  eq(true, await E(pg, () => document.body.classList.contains('resizing')), 'while dragging');
  await pg.mouse.up();
  eq(false, await E(pg, () => document.body.classList.contains('resizing')), 'after the drop');
  const w = await sideWidth(pg);
  ok(Math.abs(w - 500) <= 6, 'the edge follows the mouse: ' + w);
  eq(String(w), await lsGet(pg, 'ahm-side-w'), 'remembered');
  await pg.focus('#resizer');
  for (let i = 0; i < 30; i++) await pg.keyboard.press('ArrowRight');
  eq(800 - 240, await sideWidth(pg), 'in a window 800 px wide the panel leaves 240 px of map');
});

scenario('ui-explore: panel size: on a phone the panel is a bottom sheet: height in vh, 25..85, its own memory, 52 by default', async (pg) => {
  await pg.setViewportSize({ width: 390, height: 800 });
  await reloadPage(pg);
  await pg.evaluate(() => tab('explore'));
  const hvh = () => E(pg, () => Math.round((document.querySelector('#side').getBoundingClientRect().height / innerHeight) * 100));
  eq(52, await hvh(), 'the default');
  await pg.focus('#resizer');
  await pg.keyboard.press('ArrowUp');
  eq(55, await hvh(), 'ArrowUp +3');
  eq('55', await lsGet(pg, 'ahm-side-h'), 'its own key');
  eq(null, await lsGet(pg, 'ahm-side-w'), 'the width key is not touched');
  for (let i = 0; i < 20; i++) await pg.keyboard.press('ArrowUp');
  eq(85, await hvh(), 'the upper limit');
  for (let i = 0; i < 40; i++) await pg.keyboard.press('ArrowDown');
  eq(25, await hvh(), 'the lower limit');
  await reloadPage(pg);
  eq(25, await hvh(), 'remembered after a reload');
  await pg.dblclick('#resizer');
  eq(52, await hvh(), 'double-click: the default');
  eq(null, await lsGet(pg, 'ahm-side-h'));
});

scenario('ui-explore: panel size: the details dock: arrows change its height by 24 px (not below 120), it is remembered and reset by double-click', async (pg) => {
  await pg.setViewportSize({ width: 1280, height: 800 });
  await reloadPage(pg);
  await pg.evaluate(() => tab('explore'));
  const id = await E(pg, () => places[0].id);
  await E(pg, (id) => show(id, 'dock'), id);
  await pg.waitForSelector('#dockResizer', { state: 'attached' });
  await pg.waitForTimeout(500);
  const h = () => E(pg, () => Math.round(document.querySelector('#dock').getBoundingClientRect().height));
  const h0 = await h();
  ok(h0 >= 120, 'the dock is open: ' + h0);
  await pg.focus('#dockResizer');
  await pg.keyboard.press('ArrowUp');
  eq(h0 + 24, await h(), 'ArrowUp +24');
  eq(String(h0 + 24), await lsGet(pg, 'ahm-dock-h'));
  await pg.keyboard.press('ArrowRight'); // not a dock key
  eq(h0 + 24, await h(), 'other keys do nothing');
  for (let i = 0; i < 40; i++) await pg.keyboard.press('ArrowDown');
  eq(120, await h(), 'the dock does not get smaller than 120 px');
  eq('120px', await E(pg, () => document.querySelector('#dock').style.getPropertyValue('--dock-h')), 'the setting itself stops at 120 px (the CSS may add its own minimum)');
  eq('120', await lsGet(pg, 'ahm-dock-h'), 'and 120 is what is remembered');
  await pg.keyboard.press('ArrowUp');
  const grown = await h();
  await reloadPage(pg);
  await E(pg, (id) => show(id, 'dock'), id);
  await pg.waitForSelector('#dockResizer', { state: 'attached' });
  await pg.waitForTimeout(500);
  eq(grown, await h(), 'remembered after a reload');
  await pg.dblclick('#dockResizer');
  eq(null, await lsGet(pg, 'ahm-dock-h'), 'double-click forgets the height');
});
