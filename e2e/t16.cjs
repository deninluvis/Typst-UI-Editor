const { chromium } = require('playwright');
const ok = (name, v) => console.log((v ? 'PASS ' : 'FAIL ') + name);
const getText = (p) => p.$eval('.cm-content', el => el.innerText.replace(/\u200b/g, '').trim());
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1300, height: 800 } });
  const errors = [];
  const open = async () => {
    const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message)); p.on('dialog', d => d.accept());
    await p.goto('http://localhost:4173'); await p.waitForSelector('.pages svg', { timeout: 90000 }); return p;
  };
  const a = await open();
  const b2 = await open();
  await a.click('.cm-content'); await a.keyboard.press('Control+End'); await a.keyboard.insertText('\nFrom tab A');
  await a.waitForTimeout(1500);
  ok('tab B shows tab A edit', (await getText(b2)).includes('From tab A'));
  await b2.click('.cm-content'); await b2.keyboard.press('Control+End'); await b2.keyboard.insertText('\nFrom tab B');
  await b2.waitForTimeout(1500);
  const ta = await getText(a);
  ok('tab A shows both edits', ta.includes('From tab A') && ta.includes('From tab B'));
  await a.reload(); await a.waitForSelector('.pages svg', { timeout: 90000 });
  ok('both kept after reload', (await getText(a)).includes('From tab B'));
  ok('one document only (no false conflict)', (await a.$$('.doc-title')).length === 1);
  ok('no page errors', errors.length === 0);
  if (errors.length) console.log(errors);
  await b.close();
})();
