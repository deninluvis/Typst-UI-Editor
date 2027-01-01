const { chromium } = require('playwright');
const ok = (name, v) => console.log((v ? 'PASS ' : 'FAIL ') + name);
const text = (p) => p.$eval('.cm-content', el => el.innerText.replace(/\u200b/g, '').trim());
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1300, height: 900 } });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('http://localhost:4173'); await p.waitForSelector('.pages svg', { timeout: 90000 });
  const settle = async () => { await p.waitForTimeout(500); await p.waitForSelector('.status:not(.compiling)', { timeout: 30000 }); return !!(await p.$('.status.saved')); };

  // Templates
  const names = await p.$$eval('.topbar .template select option:not([disabled]):not([value=gallery])', os => os.map(o => o.textContent));
  ok(`templates include Invoice and Slides (${names.join(', ')})`, names.includes('Invoice') && names.includes('Slides'));
  for (const name of names) {
    await p.selectOption('.topbar .template select', { label: name });
    const fine = await settle();
    ok(`${name} template compiles` + (fine ? '' : ': ' + await p.$eval('.preview', e => e.innerText.slice(0, 200))), fine);
    if (name === 'Slides') {
      const pages = await p.$$eval('.pages g.typst-page', gs => gs.map(g => [Number(g.dataset.pageWidth), Number(g.dataset.pageHeight)]));
      ok(`slides are 16:9 pages, one per heading (${pages.length})`, pages.length === 5 && Math.abs(pages[0][0] / pages[0][1] - 16 / 9) < 0.01);
    }
  }

  // Spell check skips code
  await p.click('.cm-content'); await p.keyboard.press('Control+a');
  await p.keyboard.insertText('#set text(size: 11pt)\nHello wrld, see $x^2$ and #link("https://typst.app")[the dcs].');
  await p.waitForTimeout(300);
  const skipped = await p.$$eval('.cm-content [spellcheck=false]', els => els.map(e => e.textContent));
  ok(`code, math and calls are skipped (${JSON.stringify(skipped)})`, skipped.join('|').includes('#set text(size: 11pt)') && skipped.includes('$x^2$') && skipped.some(s => s.includes('#link("https://typst.app")')));
  ok('prose is still checked', !skipped.some(s => s.includes('wrld') || s.includes('dcs')) && (await p.getAttribute('.cm-content', 'spellcheck')) === 'true');

  // Settings: switches
  await p.click('[aria-label="Settings"]');
  await p.click('dialog.settings label:has-text("Spell check") input');
  await p.click('dialog.settings label:has-text("Autocomplete and hover help") input');
  await p.keyboard.press('Escape');
  ok('spell check off', (await p.getAttribute('.cm-content', 'spellcheck')) === 'false' && !(await p.$('.cm-content [spellcheck=false] ~ x, .cm-content span[spellcheck=false]')));
  await p.click('.cm-content'); await p.keyboard.press('Control+End'); await p.keyboard.type('\n#tab', { delay: 50 }); await p.waitForTimeout(400);
  ok('autocomplete off', !(await p.$('.cm-tooltip-autocomplete')));
  await p.click('[aria-label="Settings"]');
  await p.click('dialog.settings label:has-text("Spell check") input');
  await p.click('dialog.settings label:has-text("Autocomplete and hover help") input');
  await p.keyboard.press('Escape');
  await p.click('.cm-content'); await p.keyboard.press('Control+End'); await p.keyboard.type('l', { delay: 50 }); await p.waitForTimeout(400);
  ok('autocomplete back on', !!(await p.$('.cm-tooltip-autocomplete')));
  await p.keyboard.press('Escape');

  // Settings: custom shortcut
  await p.click('[aria-label="Settings"]');
  await p.click('[aria-label="Change Link shortcut"]'); await p.keyboard.press('Control+s');
  ok('a key the editor needs is refused', (await p.textContent('.key-error')).includes('Save'));
  await p.keyboard.press('Control+b');
  const rows = await p.$$eval('table[aria-label="Formatting shortcuts"] tr', trs => Object.fromEntries(trs.map(tr => [tr.cells[1].textContent, tr.cells[0].textContent])));
  ok(`Ctrl+B moves from Bold to Link (${rows.Link}, ${rows.Bold})`, rows.Link === 'Ctrl + B' && rows.Bold === 'None');
  await p.keyboard.press('Escape');
  ok('toolbar tooltip shows the new key', (await p.getAttribute('.tools [aria-label^="Link"]', 'title')) === 'Link (Ctrl + B)');
  await p.click('.cm-content'); await p.keyboard.press('Control+a'); await p.keyboard.insertText('word'); await p.keyboard.press('Control+a');
  await p.keyboard.press('Control+b');
  ok('the new shortcut runs Link', (await text(p)).startsWith('#link("https://")[word'));
  await p.reload(); await p.waitForSelector('.pages svg', { timeout: 90000 });
  ok('shortcut kept after reload', (await p.getAttribute('.tools [aria-label^="Link"]', 'title')) === 'Link (Ctrl + B)');
  await p.click('[aria-label="Settings"]'); await p.click('dialog.settings footer .link'); await p.keyboard.press('Escape');
  ok('Reset settings brings back Ctrl+B for Bold', (await p.getAttribute('.tools [aria-label^="Bold"]', 'title')) === 'Bold (Ctrl + B)');
  ok('no page errors', errs.length === 0); if (errs.length) console.log(errs);
  await b.close();
})();
