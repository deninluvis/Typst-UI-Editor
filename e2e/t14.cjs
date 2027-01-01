const { chromium } = require('playwright');
const fs = require('fs');
const S = __dirname + '/fixtures/';
const ok = (name, v) => console.log((v ? 'PASS ' : 'FAIL ') + name);
const INDEX = JSON.stringify([
  { name: 'demo', version: '0.1.0', description: 'A demo package', keywords: ['test'] },
  { name: 'demo', version: '0.0.9', description: 'old', keywords: [] },
  { name: 'cetz', version: '0.3.4', description: 'Drawing with Typst', keywords: ['draw'] },
]);
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } }); const p = await ctx.newPage();
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  let offline = false, tarballHits = 0;
  await ctx.route('https://packages.typst.org/preview/index.json', r => r.fulfill({ body: INDEX, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' } }));
  await ctx.route('https://packages.typst.org/preview/demo-0.1.0.tar.gz', r => {
    if (offline) return r.abort('internetdisconnected');
    tarballHits++; return r.fulfill({ body: fs.readFileSync(S + 'demo-0.1.0.tar.gz'), contentType: 'application/gzip', headers: { 'access-control-allow-origin': '*' } });
  });
  await p.goto('http://localhost:4173'); await p.waitForSelector('.pages svg', { timeout: 90000 });
  const text = () => p.$eval('.cm-content', el => el.innerText.replace(/​/g, '').trim());
  const setDoc = async (t) => { await p.click('.cm-content'); await p.keyboard.press('Control+a'); await p.keyboard.insertText(t); };
  const compiles = async () => { await p.waitForTimeout(400); await p.waitForSelector('.status:not(.compiling)', { timeout: 20000 }); return !!(await p.$('.status.saved')); };
  const errText = () => p.$eval('.preview .error', e => e.innerText).catch(() => '');
  const check = async (name) => ok(name + ((await compiles()) ? '' : ': ' + await errText()), await p.$('.status.saved'));

  // Packages
  await setDoc(''); await p.click('[aria-label="Packages"]');
  await p.waitForSelector('dialog.packages [aria-label="Insert demo"]', { timeout: 10000 });
  ok('package list shows newest versions', (await p.$$('dialog.packages .packages-list li')).length === 2 && (await p.$eval('dialog.packages .packages-list', e => e.innerText)).includes('0.1.0'));
  await p.fill('dialog.packages input[type=search]', 'drawing');
  ok('search by description', JSON.stringify(await p.$$eval('dialog.packages .packages-list b', bs => bs.map(x => x.textContent))) === '["cetz"]');
  await p.fill('dialog.packages input[type=search]', 'demo'); await p.click('dialog.packages [aria-label="Insert demo"]');
  ok('import line inserted', (await text()) === '#import "@preview/demo:0.1.0": *');
  await p.keyboard.press('Control+End'); await p.keyboard.insertText('\n#hello("you")');
  await check('package compiles');
  ok('package downloaded once', tarballHits === 1);

  // Offline: a reload with no network still compiles from the package cache
  offline = true;
  await p.reload(); await p.waitForSelector('.pages svg, .preview .error', { timeout: 90000 });
  await check('package works offline after a reload');

  // Packages still work when an uploaded font switches the compiler's default providers
  offline = false;
  await p.click('[aria-label="Project files"]');
  const fc = p.waitForEvent('filechooser'); await p.click('dialog.files >> text=Upload files'); await (await fc).setFiles(S + 'up/Caladea-Regular.ttf');
  await p.waitForTimeout(500); await p.reload(); await p.waitForSelector('.pages svg, .preview .error', { timeout: 90000 });
  await setDoc('#import "@preview/demo:0.1.0": *\n#set text(font: "Caladea")\n#hello("fonts")'); await check('package works with an uploaded font');

  // Scripting palette
  await p.click('[aria-label="Scripting"]');
  const tabs = await p.$$eval('section[aria-label="Scripting"] [role=tab]', ts => ts.map(t => t.textContent));
  let total = 0;
  for (const tab of tabs) {
    await p.click(`section[aria-label="Scripting"] [role=tab]:text("${tab}")`);
    const names = await p.$$eval('.palette-cell', cs => cs.map(c => c.getAttribute('aria-label')));
    const bad = [];
    for (const n of names) { await setDoc('= Heading\nText\n'); await p.keyboard.press('Control+End'); await p.click(`.palette-cell[aria-label="${n}"]`); if (!(await compiles())) bad.push(n + ': ' + await errText()); }
    total += names.length;
    ok(`all ${names.length} ${tab} snippets compile` + (bad.length ? ': ' + bad.join(' | ') : ''), bad.length === 0);
  }
  ok(`${total} snippets`, total >= 30);
  await p.click('[aria-label="Close scripting"]');

  // Autocomplete and hover
  await setDoc('#let greeting = [Hi]\n'); await p.keyboard.type('#rec', { delay: 50 });
  await p.waitForSelector('.cm-tooltip-autocomplete', { timeout: 5000 }).catch(() => {});
  ok('autocomplete offers rect', (await p.$$eval('.cm-tooltip-autocomplete li', ls => ls.map(l => l.innerText))).some(t => t.startsWith('rect')));
  await p.waitForTimeout(300); // CodeMirror ignores keys for 75 ms after the list opens
  await p.keyboard.press('Enter');
  const accepted = await text(); ok('accepting completes the name: ' + JSON.stringify(accepted), accepted.endsWith('#rect'));
  await p.keyboard.press('Enter'); await p.keyboard.type('#gre', { delay: 50 });
  await p.waitForSelector('.cm-tooltip-autocomplete', { timeout: 5000 }).catch(() => {});
  ok('autocomplete offers own #let names', (await p.$$eval('.cm-tooltip-autocomplete li', ls => ls.map(l => l.innerText))).some(t => t.startsWith('greeting')));
  await p.keyboard.press('Escape');
  await setDoc('#rect(width: 1cm)'); await p.keyboard.press('Escape');
  const box = await p.evaluate(() => { const r = document.createRange(); const n = document.createTreeWalker(document.querySelector('.cm-line'), NodeFilter.SHOW_TEXT).nextNode(); r.setStart(n, 2); r.setEnd(n, 3); const b = r.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
  await p.mouse.move(box.x, box.y); await p.waitForSelector('.hover-help', { timeout: 5000 }).catch(() => {});
  ok('hover shows help', ((await p.$eval('.hover-help', e => e.innerText).catch(() => '')) || '').includes('rect(width, height'));
  ok('no page errors ' + errors.join(' | '), errors.length === 0);
  await b.close();
})();
