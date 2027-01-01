const { chromium } = require('playwright');
const ok = (name, v) => console.log((v ? 'PASS ' : 'FAIL ') + name);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.goto('http://localhost:4173'); await p.waitForSelector('.pages svg', { timeout: 90000 });
  const text = () => p.$eval('.cm-content', el => el.innerText.replace(/\u200b/g, '').trim());
  const setDoc = async (t, left = 0) => { await p.click('.cm-content'); await p.keyboard.press('Control+a'); await p.keyboard.insertText(t); for (let i = 0; i < left; i++) await p.keyboard.press('ArrowLeft'); };
  const compiles = async () => { await p.waitForTimeout(400); await p.waitForSelector('.status:not(.compiling)', { timeout: 20000 }); return !!(await p.$('.status.saved')); };
  const errText = () => p.$eval('.preview .error', e => e.innerText).catch(() => '');
  await p.click('[aria-label="Math palette"]'); ok('palette opens', !!(await p.$('.math-panel')));
  await setDoc('Text ');
  await p.click('.math-tab, [role=tab]:text("Greek")'); await p.click('.math-cell[aria-label="alpha"]');
  ok('symbol outside math gets $…$', (await text()) === 'Text $alpha$');
  const tabs = await p.$$eval('.math-tabs [role=tab]', ts => ts.map(t => t.textContent).filter(t => t !== 'Templates'));
  for (const tab of tabs) {
    await setDoc('$x $', 1); await p.click(`.math-tabs [role=tab]:text("${tab}")`);
    const names = await p.$$eval('.math-cell', cs => cs.map(c => c.getAttribute('aria-label')));
    for (const n of names) await p.click(`.math-cell[aria-label="${n}"]`);
    ok(`all ${names.length} ${tab} symbols compile` + (await compiles() ? '' : ': ' + await errText()), await p.$('.status.saved'));
  }
  await p.click('[role=tab]:text("Templates")');
  const templates = await p.$$eval('.math-cell', cs => cs.map(c => c.getAttribute('aria-label')));
  const bad = [];
  for (const t of templates) { await setDoc('Text '); await p.click(`.math-cell[aria-label="${t}"]`); if (!(await compiles())) bad.push(t + ': ' + await errText()); }
  ok(`all ${templates.length} templates compile outside math` + (bad.length ? ': ' + bad.join(' | ') : ''), bad.length === 0);
  const bad2 = [];
  for (const t of templates) { await setDoc('$ $', 1); await p.click(`.math-cell[aria-label="${t}"]`); if (!(await compiles())) bad2.push(t + ': ' + await errText()); }
  ok('all templates compile inside math' + (bad2.length ? ': ' + bad2.join(' | ') : ''), bad2.length === 0);
  await setDoc('$ $', 1); await p.click('.math-cell[aria-label="Fraction"]');
  ok('template inside math has no extra $', (await text()) === '$ frac(a, b)$');
  await setDoc('$x$', 1); await p.keyboard.press('Shift+ArrowLeft'); await p.click('.math-cell[aria-label="Square root"]');
  ok('template wraps the selection', (await text()) === '$sqrt(x)$');
  await setDoc('Area: $ pi r^2 $', 3);
  await p.waitForSelector('.math-preview svg', { timeout: 20000 }).then(() => ok('live equation preview', true), () => ok('live equation preview', false));
  await p.keyboard.press('Control+Home');
  await p.waitForTimeout(500); ok('preview hint outside math', (await p.$eval('.math-preview', e => e.innerText)).includes('Place the cursor'));
  await p.check('.math-number input'); ok('numbering on', (await text()).includes('#set math.equation(numbering: "(1)")') && await compiles());
  await p.uncheck('.math-number input'); await p.waitForTimeout(300); ok('numbering off removes it', !(await text()).includes('math.equation'));
  ok('no page errors', errors.length === 0);
  await b.close();
})();
