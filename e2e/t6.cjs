const { chromium } = require('playwright');
const ok = (name, v) => console.log((v ? 'PASS ' : 'FAIL ') + name);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 800 } });
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.goto('http://localhost:4173'); await p.waitForSelector('.pages svg', { timeout: 90000 });
  async function setWord() { await p.click('.cm-content'); await p.keyboard.press('Control+a'); await p.keyboard.insertText('word'); await p.keyboard.press('Control+a'); }
  async function compiles() {
    await p.waitForTimeout(350); await p.waitForSelector('.status:not(.compiling)', { timeout: 20000 });
    return !!(await p.$('.status.saved'));
  }
  const text = () => p.$eval('.cm-content', el => el.innerText.replace(/​/g, '').trim());
  const titles = await p.$$eval('.formatbar button.tool', bs => bs.map(b => b.title).filter(t => t !== 'Insert table'));
  ok(`format bar has ${titles.length} buttons`, titles.length === 21);
  const bad = [];
  for (const t of titles) { await setWord(); await p.click(`.formatbar button[title="${t}"]`); if (!(await compiles())) bad.push(t + ' → ' + await text()); }
  ok('every format button compiles' + (bad.length ? ': ' + bad.join(' | ') : ''), bad.length === 0);
  const selects = { Font: null, Size: ['8', '36'], Colour: ['red', 'navy', 'fuchsia'], 'Code block': ['python', 'typst', 'json'] };
  const badSel = [];
  for (const [label, vals] of Object.entries(selects)) {
    const all = await p.$$eval(`select[aria-label="${label}"] option:not([disabled])`, os => os.map(o => o.value));
    for (const v of vals ?? all) { await setWord(); await p.selectOption(`select[aria-label="${label}"]`, v); if (!(await compiles())) badSel.push(`${label}=${v} → ${await text()}`); }
  }
  ok('every select compiles' + (badSel.length ? ': ' + badSel.join(' | ') : ''), badSel.length === 0);
  ok('select resets to its label', (await p.$eval('select[aria-label="Size"]', s => s.value)) === '');
  // inline errors
  await p.click('.cm-content'); await p.keyboard.press('Control+a'); await p.keyboard.insertText('Hi #foo there');
  await p.waitForSelector('.status.error', { timeout: 20000 }); await p.waitForTimeout(300);
  const box = await p.$eval('.preview .error', e => e.innerText);
  ok('error box says the line, in plain English and as Typst wrote it', box.includes('Line 1:') && box.includes('doesn\'t know "foo"') && box.includes('unknown variable: foo'));
  ok('error underlined at foo', (await p.$eval('.cm-lintRange-error', e => e.innerText).catch(() => '')) === 'foo');
  await p.keyboard.press('Control+a'); await p.keyboard.insertText('Hi there');
  await p.waitForSelector('.status.saved', { timeout: 20000 }); await p.waitForTimeout(200);
  ok('fixing removes the underline', (await p.$('.cm-lintRange-error')) === null && (await p.$('.preview .error')) === null);
  ok('no page errors', errors.length === 0);
  await b.close();
})();
