const { chromium } = require('playwright');
const ok = (name, v) => console.log((v ? 'PASS ' : 'FAIL ') + name);
const DOC = '#outline()\n= One\nA\n#pagebreak()\n```\n= fake\n```\n= Two\nB\n#pagebreak()\n== Three\nC';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1300, height: 900 } });
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.addInitScript((d) => { if (!localStorage.getItem('docs')) localStorage.setItem('doc', d); }, DOC);
  await p.goto('http://localhost:4173'); await p.waitForSelector('g.typst-page', { timeout: 90000 }); await p.waitForTimeout(500);
  const activeLine = () => p.$eval('.cm-activeLine', el => el.innerText);
  const clickPage = async (i, frac) => {
    const page = p.locator('g.typst-page').nth(i); await page.scrollIntoViewIfNeeded();
    const r = await page.boundingBox(); await p.mouse.click(r.x + r.width / 2, r.y + r.height * frac); await p.waitForTimeout(500);
  };
  await clickPage(1, 0.5); ok('page 2 → = Two (skips fake heading in raw block)', (await activeLine()) === '= Two');
  await clickPage(2, 0.5); ok('page 3 → == Three', (await activeLine()) === '== Three');
  await clickPage(0, 0.97); ok('page 1 below heading → = One', (await activeLine()) === '= One');
  await clickPage(0, 0.02); ok('top margin of page 1 → line 1', (await activeLine()) === '#outline()');
  // break the document, then click: no crash, no jump
  await p.click('.cm-content'); await p.keyboard.press('Control+End'); await p.keyboard.insertText('\n#foo(');
  await p.waitForSelector('.status.error', { timeout: 15000 });
  const before = await activeLine();
  await clickPage(1, 0.5); ok('error doc: no jump', (await activeLine()) === before);
  ok('no page errors', errors.length === 0);
  await b.close();
})();
