const { chromium } = require('playwright');
const ok = (name, v) => console.log((v ? 'PASS ' : 'FAIL ') + name);
const getText = (p) => p.$eval('.cm-content', el => el.innerText.replace(/​/g, '').trim());
async function open(b, init) {
  const p = await b.newPage({ viewport: { width: 1300, height: 800 } });
  const errors = []; p.on('pageerror', e => errors.push(e.message)); p.on('dialog', d => d.accept());
  if (init) await p.addInitScript(init);
  await p.goto('http://localhost:4173'); await p.waitForSelector('.pages svg', { timeout: 90000 });
  return { p, errors };
}
(async () => {
  const b = await chromium.launch();
  // 1. storage full: error must stay visible and status must not say Saved
  {
    const { p, errors } = await open(b, () => {
      const real = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (...a) { if (window.__full) throw new DOMException('full', 'QuotaExceededError'); return real.apply(this, a); };
    });
    await p.evaluate(() => { window.__full = true; });
    await p.click('.cm-content'); await p.keyboard.insertText('more text');
    await p.waitForTimeout(1500);
    ok('storage-full message stays visible', (await p.$eval('.preview', el => el.innerText)).includes('storage is full'));
    ok('status is not "Saved"', !(await p.$('.status.saved')));
    const r = await p.locator('.resizer').boundingBox();
    await p.mouse.move(r.x + 3, r.y + 200); await p.mouse.down(); await p.mouse.move(500, r.y + 200, { steps: 3 }); await p.mouse.up();
    await p.waitForTimeout(300);
    ok('no crash when storage is full', errors.length === 0 && !!(await p.$('.cm-content')));
    await p.close();
  }
  // 2. undo must not carry over between two documents with identical text
  {
    const { p } = await open(b);
    await p.click('[aria-label="New document"]');            // doc A (blank)
    await p.click('[aria-label="New document"]');            // doc B (blank), current
    await p.click('.cm-content'); await p.keyboard.insertText('secret'); await p.waitForTimeout(100);
    await p.keyboard.press('Control+a'); await p.keyboard.press('Delete'); await p.waitForTimeout(400); // B is blank again
    const blanks = p.locator('.doc-title', { hasText: 'Untitled' });
    for (let i = 0; i < await blanks.count(); i++) {          // switch to the other blank doc
      if (!(await blanks.nth(i).evaluate(el => el.closest('li').classList.contains('current')))) { await blanks.nth(i).click(); break; }
    }
    await p.click('.cm-content'); await p.keyboard.press('Control+z'); await p.waitForTimeout(200);
    ok('undo does not leak between identical docs', (await getText(p)) === '');
    await p.close();
  }
  await b.close();
})();
