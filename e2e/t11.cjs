const { chromium } = require('playwright');
const fs = require('fs');
const S = __dirname + '/fixtures/';
const ok = (name, v) => console.log((v ? 'PASS ' : 'FAIL ') + name);
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 900 }, acceptDownloads: true }); const p = await ctx.newPage();
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  p.on('dialog', d => d.accept());
  await p.goto('http://localhost:4173'); await p.waitForSelector('.pages svg', { timeout: 90000 });
  const text = () => p.$eval('.cm-content', el => el.innerText.replace(/​/g, '').trim());
  const setDoc = async (t) => { await p.click('.cm-content'); await p.keyboard.press('Control+a'); await p.keyboard.insertText(t); };
  const compiles = async () => { await p.waitForTimeout(400); await p.waitForSelector('.status:not(.compiling)', { timeout: 20000 }); return !!(await p.$('.status.saved')); };
  const errText = () => p.$eval('.preview .error', e => e.innerText).catch(() => '');
  const check = async (name) => ok(name + ((await compiles()) ? '' : ': ' + await errText()), await p.$('.status.saved'));
  const openFiles = async () => { await p.click('[aria-label="Project files"]'); await p.waitForSelector('dialog.files[open]'); };
  const FONT_CHECK = '#context assert(measure(text(font: "Caladea", fallback: false)[Hello]).width != measure(text(font: "NoSuchFont", fallback: false)[Hello]).width)';

  await setDoc(FONT_CHECK);
  ok('font check fails before the font is added', !(await compiles()));
  await openFiles(); ok('empty list', !!(await p.$('dialog.files .empty')));
  const fc = p.waitForEvent('filechooser'); await p.click('dialog.files >> text=Upload files');
  await (await fc).setFiles(['scores.csv', 'info.json', 'conf.toml', 'data.xml', 'part.typ', 'Caladea-Regular.ttf'].map(f => S + 'up/' + f));
  await p.waitForTimeout(500);
  const names = await p.$$eval('dialog.files [aria-label="Files"] .name', ns => ns.map(n => n.textContent));
  ok('files sorted into folders', JSON.stringify(names) === JSON.stringify(['/data/conf.toml', '/data/data.xml', '/data/info.json', '/data/scores.csv', '/fonts/Caladea-Regular.ttf (Caladea)', '/part.typ']));
  ok('font reload notice', await p.isVisible('dialog.files .setup-warning'));
  await p.click('dialog.files [aria-label="Close"]');

  for (const path of ['/data/scores.csv', '/data/info.json', '/data/conf.toml', '/data/data.xml', '/part.typ']) {
    await setDoc('= Doc\n'); await p.keyboard.press('Control+End');
    await openFiles(); await p.click(`dialog.files [aria-label="Insert ${path}"]`);
    ok(`dialog closes after insert ${path}`, !(await p.isVisible('dialog.files')));
    await check(`insert ${path} compiles`);
  }
  await setDoc('= Doc\n'); await p.keyboard.press('Control+End');
  await openFiles(); await p.click('dialog.files [aria-label="Insert /data/scores.csv"]');
  ok('CSV becomes a table', (await text()).includes('#table(columns: rows.first().len(), ..rows.flatten())'));

  // Fonts: available after a reload, in the Font picker and to Typst
  await p.reload(); await p.waitForSelector('.pages svg, .preview .error', { timeout: 90000 });
  ok('uploaded font in Font picker', (await p.$$eval('select[aria-label="Font"] option', os => os.map(o => o.value))).includes('Caladea'));
  await setDoc(FONT_CHECK); await check('uploaded font is used after reload');
  await openFiles(); await p.click('dialog.files [aria-label="Insert /fonts/Caladea-Regular.ttf"]');
  ok('font insert sets the font', (await text()).includes(`#set text(font: "Caladea")`));

  // Other documents can be included
  await p.click('.sidebar [aria-label="New document"], .sidebar button[title="New document"]').catch(() => {});
  await setDoc('= Chapter Two\nChapter two text.');
  await p.click('.sidebar li >> nth=1'); await p.waitForTimeout(300);
  await setDoc('= Book\n'); await p.keyboard.press('Control+End');
  await openFiles();
  ok('other document listed', (await p.$$eval('dialog.files [aria-label="Other documents"] .name', ns => ns.map(n => n.textContent))).includes('/chapter-two.typ'));
  await p.click('dialog.files [aria-label="Include /chapter-two.typ"]');
  ok('include inserted', (await text()).includes('#include "/chapter-two.typ"'));
  await check('included document compiles');

  // Delete
  await openFiles(); await p.click('dialog.files [aria-label="Delete /data/data.xml"]'); await p.waitForTimeout(300);
  ok('file deleted', !(await p.$('dialog.files [aria-label="Delete /data/data.xml"]')));

  // Export, then import into a clean browser
  const dl = p.waitForEvent('download'); await p.click('dialog.files >> text=Export project');
  const zipPath = require('os').tmpdir() + '/' + 'project.zip'; await (await dl).saveAs(zipPath);
  ok('zip exported', fs.statSync(zipPath).size > 1000);
  const p2 = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage();
  await p2.goto('http://localhost:4173'); await p2.waitForSelector('.pages svg', { timeout: 90000 });
  const before = (await p2.$$('.sidebar li')).length;
  await p2.click('[aria-label="Project files"]');
  const fc2 = p2.waitForEvent('filechooser'); await p2.click('dialog.files >> text=Import project'); await (await fc2).setFiles(zipPath);
  await p2.waitForTimeout(800);
  const after = (await p2.$$('.sidebar li')).length;
  ok(`import adds documents (${before} → ${after})`, after > before);
  ok('import adds files', (await p2.$$('dialog.files [aria-label="Files"] li:not(.empty)')).length === 5);
  ok('no page errors ' + errors.join(' | '), errors.length === 0);
  await b.close();
})();
