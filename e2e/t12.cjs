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

  await p.click('[aria-label="Draw and layout"]'); ok('panel opens', !!(await p.$('section[aria-label="Draw and layout"]')));
  const tabs = await p.$$eval('section[aria-label="Draw and layout"] [role=tab]', ts => ts.map(t => t.textContent));
  let total = 0;
  for (const tab of tabs) {
    await p.click(`section[aria-label="Draw and layout"] [role=tab]:text("${tab}")`);
    const names = await p.$$eval('.palette-cell', cs => cs.map(c => c.getAttribute('aria-label')));
    const bad = [];
    for (const n of names) { await setDoc('Text '); await p.click(`.palette-cell[aria-label="${n}"]`); if (!(await compiles())) bad.push(n + ': ' + await errText()); }
    total += names.length;
    ok(`all ${names.length} ${tab} items compile` + (bad.length ? ': ' + bad.join(' | ') : ''), bad.length === 0);
  }
  ok(`${total} items in total`, total >= 30);
  await p.click('section[aria-label="Draw and layout"] [role=tab]:text("Transforms")');
  await setDoc('Hello'); await p.keyboard.press('Shift+Home'); await p.click('.palette-cell[aria-label="Rotate"]');
  ok('wraps the selection', (await text()) === '#rotate(15deg, reflow: true)[Hello]');
  await p.click('[aria-label="Close draw and layout"]'); ok('panel closes', !(await p.$('section[aria-label="Draw and layout"]')));
  ok('no page errors ' + errors.join(' | '), errors.length === 0);
  await b.close();
})();
