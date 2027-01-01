const { chromium } = require('playwright');
const fs = require('fs');
const getText = (p) => p.$eval('.cm-content', el => el.innerText.replace(/\u200b/g, ''));
async function setText(p, text) { await p.click('.cm-content'); await p.keyboard.press('Control+a'); await p.keyboard.press('Delete'); if (text) await p.keyboard.insertText(text); }
const ok = (name, v) => console.log((v ? 'PASS ' : 'FAIL ') + name);
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1300, height: 800 }, acceptDownloads: true });
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('pageerror', e.message));
  p.on('dialog', d => d.accept());
  await p.goto('http://localhost:4173');
  await p.waitForSelector('.pages svg', { timeout: 90000 });
  ok('preview renders', true);
  await p.waitForSelector('.status.saved'); ok('status saved', true);
  ok('word count shown', /\d+ words/.test(await p.innerText('.statusbar')));
  // bold
  await setText(p, 'Second'); await p.keyboard.press('Control+a');
  await p.click('[title^="Bold"]'); ok('bold', (await getText(p)).trim() === '*Second*');
  await p.click('.cm-content'); await p.keyboard.press('Control+z'); ok('undo bold', (await getText(p)).trim() === 'Second');
  await p.keyboard.press('Control+a'); await p.keyboard.press('Control+i'); ok('ctrl+i', (await getText(p)).trim() === '_Second_');
  ok('highlight heading colour', await (async () => { await setText(p, '= Head'); return p.$eval('.cm-line span', el => getComputedStyle(el).fontWeight === '700'); })());
  // error status
  await setText(p, '#foo('); await p.waitForSelector('.status.error', { timeout: 15000 }); ok('error status', true);
  // template (confirm auto-accepted)
  const idx = await p.$eval('.template select', s => [...s.options].findIndex(o => o.textContent === 'Report') - 1);
  await p.selectOption('.template select', String(idx));
  ok('template loads', (await getText(p)).includes('Report Title'));
  await p.waitForSelector('.status.saved', { timeout: 15000 }); ok('report template compiles', true);
  for (const name of ['Letter', 'CV', 'Paper', 'Blank']) {
    const i = await p.$eval('.template select', (s, n) => [...s.options].findIndex(o => o.textContent === n) - 1, name);
    await p.selectOption('.template select', String(i)); await p.waitForTimeout(400);
    await p.waitForSelector('.status:not(.compiling)', { timeout: 15000 });
    ok(`template ${name} compiles`, await p.$('.status.saved') !== null);
  }
  // save .typ
  await setText(p, '= Saved doc');
  let dl = p.waitForEvent('download'); await p.click('[title^="Save"]');
  const saved = fs.readFileSync(await (await dl).path(), 'utf8'); ok('save .typ', saved === '= Saved doc');
  // open .typ
  const tmp = require('os').tmpdir() + '/open.typ'; fs.writeFileSync(tmp, '= Opened file\nHello');
  let fc = p.waitForEvent('filechooser'); await p.click('[title^="Open"]'); await (await fc).setFiles(tmp);
  await p.waitForFunction(() => document.querySelector('.cm-content').innerText.startsWith('= Opened')); ok('open .typ', true);
  // image
  fc = p.waitForEvent('filechooser'); await p.click('[title="Insert image"]'); await (await fc).setFiles(__dirname + '/../docs/screenshot-mobile.png');
  await p.waitForFunction(() => document.querySelector('.cm-content').innerText.includes('#image('));
  await p.waitForTimeout(800); await p.waitForSelector('.status:not(.compiling)');
  ok('image compiles', await p.$('.status.saved') !== null);
  ok('image in preview', await p.$eval('.pages', el => el.innerHTML.includes('<image')));
  // reload keeps image
  await p.reload(); await p.waitForSelector('.pages svg', { timeout: 90000 }); await p.waitForTimeout(800);
  await p.waitForSelector('.status:not(.compiling)');
  ok('image survives reload', await p.$('.status.saved') !== null && await p.$eval('.pages', el => el.innerHTML.includes('<image')));
  // zoom
  await p.click('[title="Zoom in"]'); ok('zoom', (await p.innerText('.zoom')).includes('110%'));
  // resize
  const r = await p.locator('.resizer').boundingBox();
  await p.mouse.move(r.x + 3, r.y + 200); await p.mouse.down(); await p.mouse.move(400, r.y + 200, { steps: 5 }); await p.mouse.up();
  const split = await p.evaluate(() => localStorage.getItem('split')); ok('resize (split=' + Math.round(split) + ')', split < 40);
  // pdf
  dl = p.waitForEvent('download'); await p.click('.primary');
  ok('pdf', fs.readFileSync(await (await dl).path()).subarray(0, 5).toString() === '%PDF-');
  await b.close();
})();
