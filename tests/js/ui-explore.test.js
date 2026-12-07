// Explore tab (tasks/explore.md): the place card (inline, dock, whole panel), the list rows and the notes of a card.
// Real browser (Chromium via Playwright, MapLibre stubbed), like ui-more.test.js.
/* global Event, editPlace, tab, show, cur, ex, noteText, exRender, document, getComputedStyle, AHM_CONFIG */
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
    pg.on('pageerror', (e) => errs.push('pageerror ' + e.message));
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
  eq(['#ex-edit', '#ex-nav', '#ex-stack', '#ex-locate', '#ex-fit'], g.icons, 'tools: edit, directions, add to a layer, locate, enlarge');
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
