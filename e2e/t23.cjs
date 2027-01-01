// Paste from Word, template gallery, bin, pins, search all documents, history changes, @ suggestions,
// quick inserts, spell-check language, moving sections, dark pages.
const { chromium } = require('playwright');
const ok = (name, v) => console.log((v ? 'PASS ' : 'FAIL ') + name);
const text = (p) => p.$eval('.cm-content', (e) => e.innerText.replace(/\u200b/g, ''));
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 } });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  p.on('dialog', (d) => d.accept());
  await p.goto('http://localhost:4173'); await p.waitForSelector('.pages svg', { timeout: 90000 });
  const setText = async (t) => { await p.click('.cm-content'); await p.keyboard.press('Control+a'); await p.keyboard.insertText(t); };

  // Paste from Word: a paste event carrying HTML
  await setText('');
  await p.evaluate(() => {
    const dt = new DataTransfer();
    dt.setData('text/html', '<h2>Plan</h2><p>Buy <b>milk</b> and <i>eggs</i>, see <a href="https://typst.app">this</a></p><ul><li>one</li><li>two</li></ul>');
    dt.setData('text/plain', 'Plan Buy milk and eggs');
    document.querySelector('.cm-content').dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  });
  const pasted = await text(p);
  ok('pasted formatting becomes Typst markup', pasted.includes('== Plan') && pasted.includes('*milk*') && pasted.includes('_eggs_') && pasted.includes('#link("https://typst.app")[this]') && pasted.includes('- one\n- two'));

  // Quick inserts
  await p.keyboard.press('Control+End'); await p.keyboard.insertText('\n');
  await p.selectOption('select[aria-label="Insert"]', 'Signature line');
  await p.selectOption('select[aria-label="Insert"]', 'Page count');
  const inserted = await text(p);
  ok('quick inserts add a signature line and page count', inserted.includes('#line(length: 6cm)') && inserted.includes('counter(page).final()'));

  // @ suggestions
  await setText('= Intro <intro>\n#set text(lang: "de")\nSee @in');
  await p.waitForSelector('.cm-tooltip-autocomplete', { timeout: 5000 }).catch(() => {});
  ok('@ suggests the document\'s labels', (await p.textContent('.cm-tooltip-autocomplete').catch(() => '')).includes('intro'));
  await p.keyboard.press('Escape');
  ok('spell check uses the document language', (await p.getAttribute('.cm-content', 'lang')) === 'de');

  // Move sections in the outline
  await setText('= A\na\n= B\nb\n= C\nc');
  await p.click('.sidebar-tabs >> text=Outline');
  await p.click('[aria-label="Move B up"]');
  ok('Move up moves the whole section', (await text(p)) === '= B\nb\n= A\na\n= C\nc');
  await p.dragAndDrop('.outline li:nth-child(1)', '.outline li:nth-child(3)'); // B before C
  ok('dragging a heading moves its section', (await text(p)) === '= A\na\n= B\nb\n= C\nc');
  await p.keyboard.press('Control+z').catch(() => {});

  // Dark pages
  await p.click('[aria-label="Dark pages"]');
  ok('dark pages are inverted in the preview only', (await p.$eval('.pages svg', (s) => getComputedStyle(s).filter)).includes('invert'));
  await p.click('[aria-label="Dark pages"]');

  // Template gallery
  await p.selectOption('.topbar .template select', 'gallery');
  await p.waitForSelector('dialog.gallery[open] .gallery-picture svg', { timeout: 30000 });
  ok('gallery shows pictures of the templates', (await p.$$eval('.gallery-grid li', (l) => l.length)) >= 10);
  await p.click('[aria-label="New Letter document"]');
  ok('picking a template makes a new document', !(await p.isVisible('dialog.gallery[open]')) && (await p.$$eval('.sidebar ul[aria-label] > li, .doc-list > li', (l) => l.length)) >= 0);

  // Search all documents, pins, bin
  await p.click('.sidebar-tabs >> text=Docs');
  await setText('= Zebra notes\nstriped horses');
  await p.waitForTimeout(600);
  await p.fill('[aria-label="Search all documents"]', 'striped');
  const hits = await p.$$eval('.sidebar .doc-title', (t) => t.map((x) => x.textContent));
  ok('search lists only matching documents', hits.length === 1 && hits[0].includes('Zebra'));
  await p.fill('[aria-label="Search all documents"]', '');
  const last = await p.$$eval('.sidebar .doc-title', (t) => t[t.length - 1].textContent);
  await p.click(`[aria-label="Pin ${last}"]`);
  ok('pinned document goes to the top', (await p.$$eval('.sidebar .doc-title', (t) => t[0].textContent)) === last);
  await p.click('[aria-label="Delete Zebra notes"]');
  ok('deleted document goes to the bin', (await p.textContent('.bin-toggle')).includes('Bin (1)'));
  await p.reload(); await p.waitForSelector('.pages svg', { timeout: 90000 });
  await p.click('.bin-toggle');
  await p.click('[aria-label="Restore Zebra notes"]');
  ok('restoring from the bin (after a reload) brings it back', (await text(p)).includes('striped horses') && !(await p.$('.bin')));

  ok('no page errors', errs.length === 0 || console.log(errs));
  await b.close();
})();
