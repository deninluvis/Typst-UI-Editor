const { chromium } = require('playwright');
const fs = require('fs');
const ok = (name, v) => console.log((v ? 'PASS ' : 'FAIL ') + name);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 900 }, acceptDownloads: true });
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.addInitScript(() => { if (!localStorage.getItem('docs')) localStorage.setItem('doc', '= Intro\nHello world. ' + 'Some text. '.repeat(30) + '\n= Next\nMore.'); });
  await p.goto('http://localhost:4173'); await p.waitForSelector('.pages svg', { timeout: 90000 });
  const text = () => p.$eval('.cm-content', el => el.innerText.replace(/​/g, ''));
  const compiles = async () => { await p.waitForTimeout(400); await p.waitForSelector('.status:not(.compiling)', { timeout: 20000 }); return !!(await p.$('.status.saved')); };
  const field = (label) => p.locator('dialog.setup:not(.table-builder):not(.files):not(.packages):not(.settings):not(.history) label', { hasText: new RegExp('^\\s*' + label) }).locator('input, select').first();
  await p.click('[title="Page setup"]'); ok('dialog opens', await p.$eval('dialog.setup:not(.table-builder):not(.files):not(.packages):not(.settings):not(.history)', d => d.open));
  ok('no warning without own #set lines', !(await p.$('.setup-warning')));
  await field('Paper').selectOption('a5');
  ok('A5 compiles', await compiles());
  ok('block written at top', (await text()).startsWith('// page-setup'));
  ok('preview is A5 width', (await p.$eval('g.typst-page', g => g.dataset.pageWidth)) === '420');
  const bad = [];
  const steps = [
    ['Landscape', 'check'], ['Margin', '1'], ['Columns', '2'], ['Background', 'yellow'],
    ['Header text', 'My "Report" #1'], ['Footer text', 'Draft [v2]'],
    ...['1', '1 / 1', 'i', 'I', 'a', ''].map(v => ['Page numbers', v]),
    ...['1.', '1.1', '1.a', 'I.', 'A.'].map(v => ['Heading numbers', v]),
    ...['New Computer Modern', 'DejaVu Sans Mono', 'Libertinus Serif'].map(v => ['Font', v]),
    ['Size', '13.5'], ...['de', 'fr', 'ar', 'zh', 'en'].map(v => ['Language', v]), ['Hyphenate', 'check'],
    ['Justify', 'check'], ['Line spacing', '1'], ['First-line indent', '1.5'], ['Paragraph spacing', '2'],
    ['Title', 'Quarterly "Q3" Report'], ['Author', 'Ada \\ Lovelace'], ['Keywords', 'typst, editor'],
  ];
  for (const [label, v] of steps) {
    const f = field(label); const tag = await f.evaluate(e => e.tagName + (e.type || ''));
    if (v === 'check') await f.check(); else if (tag.startsWith('SELECT')) await f.selectOption(v); else await f.fill(v);
    if (!(await compiles())) bad.push(`${label}=${v}: ` + (await p.$eval('.preview .error', e => e.innerText).catch(() => '')));
  }
  ok('every setting compiles' + (bad.length ? ': ' + bad.join(' | ') : ''), bad.length === 0);
  ok('dialog reads settings back', (await field('Title').inputValue()) === 'Quarterly "Q3" Report' && (await field('Paper').inputValue()) === 'a5');
  const dl = p.waitForEvent('download'); await p.click('dialog.setup:not(.table-builder):not(.files):not(.packages):not(.settings):not(.history) .primary'); await p.click('.topbar .primary');
  const pdf = fs.readFileSync(await (await dl).path()).toString('latin1');
  ok('PDF has the title', pdf.includes('Quarterly') || pdf.includes('Q\u00003'));
  // undo the last change (keywords) from the editor
  await p.click('.cm-content'); await p.keyboard.press('Control+z'); await p.waitForTimeout(300);
  await p.click('[title="Page setup"]');
  ok('undo reverts a dialog change', (await field('Keywords').inputValue()) !== 'typst, editor');
  await p.click('dialog.setup:not(.table-builder):not(.files):not(.packages):not(.settings):not(.history) .link'); await compiles();
  ok('reset removes the block', !(await text()).includes('page-setup'));
  await p.keyboard.press('Escape'); ok('Escape closes', !(await p.$eval('dialog.setup:not(.table-builder):not(.files):not(.packages):not(.settings):not(.history)', d => d.open)));
  // own #set line → warning
  await p.click('.cm-content'); await p.keyboard.press('Control+Home'); await p.keyboard.insertText('#set page(paper: "a4")\n');
  await p.click('[title="Page setup"]');
  ok('warning for own #set page', (await p.$eval('.setup-warning', e => e.innerText).catch(() => '')).includes('#set page (line 1)'));
  ok('no page errors', errors.length === 0);
  await b.close();
})();
