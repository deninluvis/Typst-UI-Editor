const { chromium } = require('playwright');
const ok = (name, v) => console.log((v ? 'PASS ' : 'FAIL ') + name);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.goto('http://localhost:4173'); await p.waitForSelector('.pages svg', { timeout: 90000 });
  const text = () => p.$eval('.cm-content', el => el.innerText.replace(/​/g, '').trim());
  const setDoc = async (t) => { await p.click('.cm-content'); await p.keyboard.press('Control+a'); await p.keyboard.insertText(t); };
  const compiles = async () => { await p.waitForTimeout(400); await p.waitForSelector('.status:not(.compiling)', { timeout: 20000 }); return !!(await p.$('.status.saved')); };
  const errText = () => p.$eval('.preview .error', e => e.innerText).catch(() => '');
  const check = async (name) => ok(name + ((await compiles()) ? '' : ': ' + await errText()), await p.$('.status.saved'));
  const tb = '.table-builder';

  // Table builder: merges, header, styles, caption + label
  await setDoc('= Intro <intro>\n');
  await p.click('[aria-label="Insert table"]'); ok('table dialog opens', await p.isVisible(tb));
  await p.fill(`${tb} [aria-label="Row 1, column 1"]`, 'Name');
  await p.fill(`${tb} [aria-label="Row 1, column 2"]`, 'Score #1 [x]');
  await p.fill(`${tb} [aria-label="Row 2, column 1"]`, 'Ann');
  await p.click(`${tb} [aria-label="Row 2, column 2"]`); await p.fill(`${tb} [aria-label="Row span"]`, '2');
  await p.click(`${tb} [aria-label="Row 3, column 1"]`); await p.fill(`${tb} [aria-label="Column span"]`, '1');
  await p.fill(`${tb} input[type=number] >> nth=1`, '4'); // columns
  ok('grid grows to 4 columns', (await p.$$(`${tb} .table-grid input`)).length === 12);
  await p.click(`${tb} [aria-label="Row 3, column 3"]`); await p.fill(`${tb} [aria-label="Column span"]`, '2');
  await p.selectOption(`${tb} select >> nth=0`, 'horizontal');
  await p.selectOption(`${tb} select >> nth=1`, 'blue');
  await p.selectOption(`${tb} select >> nth=2`, 'center');
  await p.fill(`${tb} input[placeholder=optional]`, 'Results');
  await p.fill(`${tb} input[placeholder^="e.g. tab"]`, 'tab:results');
  await p.click(`${tb} .primary`);
  ok('dialog closes', !(await p.isVisible(tb)));
  const t = await text();
  ok('figure with caption and label inserted', t.includes('caption: [Results],') && t.includes(') <tab:results>') && t.includes('table.cell(rowspan: 2)') && t.includes('table.cell(colspan: 2)') && t.includes('[*Score \\#1 \\[x\\]*]'));
  await check('built table compiles');

  // Each border style alone compiles
  for (const s of ['all', 'none']) {
    await setDoc(''); await p.click('[aria-label="Insert table"]');
    await p.selectOption(`${tb} select >> nth=0`, s); await p.click(`${tb} .primary`);
    await check(`plain table with borders=${s} compiles`);
  }

  // Reference picker lists labels and inserts @label
  await setDoc('= Intro <intro>\n#figure(rect(), caption: [A]) <fig:a>\nSee ');
  await p.waitForTimeout(300);
  const refs = await p.$$eval('select[aria-label="Reference"] option:not([disabled])', os => os.map(o => o.value));
  ok('reference picker lists labels', JSON.stringify(refs) === '["intro","fig:a"]');
  await p.click('.cm-content'); await p.keyboard.press('Control+End');
  await p.selectOption('select[aria-label="Reference"]', 'fig:a');
  ok('reference inserted', (await text()).endsWith('See @fig:a'));
  await check('reference compiles');

  // Figures, contents, label
  for (const k of ['Image figure', 'Table figure', 'Code figure']) {
    await setDoc('Text\n'); await p.keyboard.press('Control+End'); await p.selectOption('select[aria-label="Figure"]', k);
    await check(`${k} compiles`);
  }
  await setDoc('= A\n#figure(rect(), caption: [x])\n#figure(table(columns: 1, [y]), caption: [z])\n'); await p.keyboard.press('Control+Home');
  for (const k of ['Table of contents', 'List of figures', 'List of tables']) {
    await p.selectOption('select[aria-label="Contents"]', k); await check(`${k} compiles`);
  }
  await setDoc('= Heading'); await p.keyboard.press('Control+End'); await p.click('[aria-label="Add label"]');
  ok('label button inserts <label>', (await text()) === '= Heading <label>');
  await check('label compiles');
  ok('no page errors ' + errors.join(' | '), errors.length === 0);
  await b.close();
})();
