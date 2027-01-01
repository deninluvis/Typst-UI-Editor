// Backup reminder, share links, photo shrinking, tour, plain-English errors, styles, word goal, notes.
const { chromium } = require('playwright');
const S = __dirname + '/fixtures/';
const ok = (name, v) => console.log((v ? 'PASS ' : 'FAIL ') + name);
const text = (p) => p.$eval('.cm-content', (e) => e.innerText.replace(/\u200b/g, ''));
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
  // A first visit 8 days ago, never backed up; no system share sheet, so the link goes to the clipboard.
  await ctx.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('firstSeen', Date.now() - 8 * 864e5); localStorage.removeItem('toured') }
    delete Navigator.prototype.share
  });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const answers = []; p.on('dialog', (d) => d.accept(answers.shift() ?? ''));
  await p.goto('http://localhost:4173'); await p.waitForSelector('.pages svg', { timeout: 90000 });
  const settle = async () => { await p.waitForTimeout(700); await p.waitForSelector('.status:not(.compiling)', { timeout: 30000 }); return !!(await p.$('.status.saved')); };
  const setText = async (t) => { await p.click('.cm-content'); await p.keyboard.press('Control+a'); await p.keyboard.insertText(t); };

  // Tour
  ok('tour shows on the first visit', await p.isVisible('.tour'));
  await p.click('.tour >> text=Next'); ok('tour steps forward', (await p.textContent('.tour')).includes('2 / 4'));
  await p.click('.tour >> text=Skip'); ok('Skip closes the tour', !(await p.isVisible('.tour')));

  // Backup reminder
  ok('backup reminder after 7 days', await p.isVisible('text=Your documents are saved only in this browser'));
  const dl = p.waitForEvent('download'); await p.click('text=Back up now (.zip)');
  ok('Back up now downloads the project', (await (await dl).suggestedFilename()) === 'typst-project.zip');
  ok('reminder goes away and the backup time is kept', !(await p.isVisible('text=Back up now (.zip)')) && Number(await p.evaluate(() => localStorage.getItem('lastBackup'))) > Date.now() - 60000);

  // Share link: copied, and opening it adds a copy of the document
  const shared = '= Shared doc\n\nHello from a link, with $x^2$ and ünïcode.';
  await setText(shared); await settle();
  await p.click('[aria-label="Share as a link"]'); await p.waitForTimeout(500);
  const link = await p.evaluate(() => navigator.clipboard.readText());
  ok(`link copied (${link.length} characters)`, link.startsWith('http://localhost:4173/#share='));
  const p2 = await ctx.newPage(); p2.on('dialog', (d) => d.accept());
  await p2.goto(link); await p2.waitForSelector('.pages svg', { timeout: 90000 }); await p2.waitForTimeout(500);
  const got = (await text(p2)).trim().replace(/\n+/g, '\n'); const want = shared.replace(/\n+/g, '\n'); ok('opening the link adds the document' + (got === want ? '' : ': ' + JSON.stringify(got.slice(0, 120)) + ' hash=' + await p2.evaluate(() => location.hash.slice(0, 20))), got === want && !(await p2.evaluate(() => location.hash)));
  await p2.goto('http://localhost:4173/#share=broken!!'); await p2.waitForTimeout(1500);
  await p2.close();

  // Big photos are shrunk
  await setText('Photo:'); await p.keyboard.press('Control+End');
  const fc = p.waitForEvent('filechooser'); await p.click('[title="Insert image"]'); await (await fc).setFiles(S + 'big-photo.png');
  await p.waitForTimeout(1500);
  ok('photo inserted as a smaller JPEG', (await text(p)).includes('#image("/images/big-photo.jpg"'));
  ok('it compiles', await settle());

  // Plain-English errors that jump to the line
  await setText('Line one\nLine two #foo\n'); await p.waitForSelector('.problems', { timeout: 15000 });
  const problem = await p.textContent('.problems');
  ok(`error in plain English (${problem.slice(0, 80)})`, problem.includes('doesn\'t know "foo"') && problem.includes('Line 2'));
  await p.click('.problems button');
  ok('clicking the error moves the cursor to its line', await p.evaluate(() => { const s = getSelection(); return s.anchorNode && s.anchorNode.parentElement.closest('.cm-line')?.textContent.includes('Line two'); }));

  // Style and Centre title only
  await setText('= Title\n\nBody text.'); await settle();
  await p.click('[aria-label="Page setup"]');
  const dlg = 'dialog[aria-labelledby=setup-title]';
  await p.selectOption(`${dlg} label:has-text("Style") select`, 'modern');
  await p.click(`${dlg} label:has-text("Centre title only") input`);
  await p.click(`${dlg} button:has-text("Done")`);
  const src = await text(p);
  ok('Modern style writes its rules', src.includes('#show heading: set text(fill: rgb("#4f46e5"))'));
  ok('Centre title only writes its rule', src.includes('#show heading.where(level: 1): align.with(center)'));
  ok('it compiles', await settle());

  // Word goal
  answers.push('10'); await p.click('.statusbar .goal'); await p.waitForTimeout(300);
  ok('word goal shows progress', /\d+ \/ 10 words/.test(await p.textContent('.statusbar .goal')) && await p.isVisible('.statusbar progress'));

  // Notes
  await setText('= Title\nText // check this\n#link("https://typst.app")[docs]\n// TODO: add a figure\n');
  await p.click('[role=tab]:text("Notes")');
  const notes = await p.$$eval('.notes li', (ls) => ls.map((l) => l.textContent));
  ok(`notes list the comments only (${JSON.stringify(notes)})`, notes.length === 2 && notes[0].includes('check this') && notes[1].includes('TODO: add a figure'));
  await p.click('.notes li >> nth=1');
  ok('clicking a note moves the cursor', await p.evaluate(() => getSelection().anchorNode?.parentElement.closest('.cm-line')?.textContent.includes('TODO')));

  ok('no page errors', !errs.length); if (errs.length) console.log(errs);
  await b.close();
})();
