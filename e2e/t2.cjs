const { chromium } = require('playwright');
const ok = (name, v) => console.log((v ? 'PASS ' : 'FAIL ') + name);
const getText = (p) => p.$eval('.cm-content', el => el.innerText.replace(/​/g, '').trim());
const titles = (p) => p.$$eval('.doc-title', els => els.map(e => e.textContent));
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1300, height: 800 } });
  p.on('pageerror', e => console.log('pageerror', e.message));
  p.on('dialog', d => d.accept());
  await p.addInitScript(() => { if (!sessionStorage.getItem('seeded') && !sessionStorage.setItem('seeded', '1')) localStorage.setItem('doc', '= Old doc\nkept'); });
  await p.goto('http://localhost:4173'); await p.waitForSelector('.pages svg', { timeout: 90000 });
  ok('migrated old doc', (await getText(p)).startsWith('= Old doc'));
  ok('sidebar shows it', JSON.stringify(await titles(p)) === '["Old doc"]');
  await p.click('[aria-label="New document"]');
  ok('new doc is empty', (await getText(p)) === '');
  await p.click('.cm-content'); await p.keyboard.insertText('= Second');
  await p.waitForTimeout(400);
  ok('two docs listed', (await titles(p)).length === 2 && (await titles(p))[0] === 'Second');
  await p.click('.doc-title:text("Old doc")');
  ok('switch shows old doc', (await getText(p)).startsWith('= Old doc'));
  await p.click('.cm-content'); await p.keyboard.press('Control+z');
  ok('undo does not leak other doc', (await getText(p)).startsWith('= Old doc\nkept'));
  await p.click('.doc-title:text("Second")'); ok('switch back', (await getText(p)) === '= Second');
  await p.waitForTimeout(500); await p.reload(); await p.waitForSelector('.pages svg', { timeout: 90000 }); // the wait lets the switch reach IndexedDB first
  ok('persist after reload', (await titles(p)).length === 2 && (await getText(p)) === '= Second');
  const idx = await p.$eval('.template select', s => [...s.options].findIndex(o => o.textContent === 'Report') - 1);
  await p.selectOption('.template select', String(idx));
  ok('template makes new doc', (await titles(p)).length === 3 && (await getText(p)).includes('Report Title'));
  await p.click('li.current .delete'); await p.waitForTimeout(200);
  ok('delete current', (await titles(p)).length === 2);
  for (let i = 0; i < 2; i++) { await p.click('li.current .delete'); await p.waitForTimeout(200); }
  ok('delete last leaves blank', JSON.stringify(await titles(p)) === '["Untitled"]' && (await getText(p)) === '');
  await p.click('[aria-label="Documents"]'); ok('sidebar toggles', (await p.$('.sidebar')) === null);
  await b.close();
})();
