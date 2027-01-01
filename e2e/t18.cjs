const { chromium } = require('playwright');
const fs = require('fs');
const INDEX = __dirname + '/../dist/index.html';
const ok = (name, v) => console.log((v ? 'PASS ' : 'FAIL ') + name);
const text = (p) => p.$eval('.cm-content', el => el.innerText.replace(/\u200b/g, '').trim());
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1300, height: 800 } });
  // Lets the test move the clock forward without touching timers.
  await ctx.addInitScript(() => { const real = Date.now; window.__skew = 0; Date.now = () => real() + window.__skew; });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('http://localhost:4173'); await p.waitForSelector('.pages svg', { timeout: 90000 });

  const setDoc = async (t) => { await p.click('.cm-content'); await p.keyboard.press('Control+a'); await p.keyboard.insertText(t); await p.waitForTimeout(400); };
  await setDoc('= Version A');
  await p.evaluate(() => { window.__skew += 11 * 60 * 1000; });
  await setDoc('= Version B');
  await p.click('[aria-label="Version history"]');
  const versions = await p.$$eval('.history-list summary', s => s.length);
  ok(`history lists earlier versions (${versions})`, versions >= 2);
  const firstPre = await p.$eval('.history-list li:first-child pre.diff', e => [...e.querySelectorAll('.del')].map(x => x.textContent.slice(2).trim()).join('\n'));
  ok('newest version is the text before the last gap', firstPre === '= Version A');
  ok('history shows what changed since (added and removed lines)', (await p.$$eval('.history-list li:first-child .diff .add', a => a.length)) > 0);
  await p.click('.history-list li:first-child .link');
  ok('restore puts the old text back', (await text(p)) === '= Version A' && !(await p.isVisible('dialog.history[open]')));
  await p.waitForTimeout(400);
  await p.click('[aria-label="Version history"]');
  ok('restoring keeps the replaced text as a version', (await p.$eval('.history-list li:first-child pre.diff', e => [...e.querySelectorAll('.del')].map(x => x.textContent.slice(2).trim()).join('\n'))) === '= Version B');
  await p.keyboard.press('Escape');
  await p.click('.cm-content'); await p.keyboard.press('Control+z');

  ok('Ctrl+Z undoes the restore', (await text(p)) === '= Version B');
  await p.waitForTimeout(600);
  await p.reload(); await p.waitForSelector('.pages svg', { timeout: 90000 });
  await p.click('[aria-label="Version history"]');
  ok('history survives a reload', (await p.$$eval('.history-list summary', s => s.length)) >= 3);
  await p.keyboard.press('Escape');

  await p.click('[aria-label^="Find and replace"]');
  ok('Find and replace opens the search panel', await p.isVisible('.cm-search'));
  await p.keyboard.press('Escape');

  await p.click('[aria-label="Settings"]');
  // the browser answers "persisted?" asynchronously, so wait for the row
  ok('Settings shows whether data is kept permanently', await p.waitForFunction(() => document.querySelector('[aria-label="Storage used"]')?.innerText.includes('Kept permanently'), null, { timeout: 10000 }).then(() => true, () => false));
  await p.keyboard.press('Escape');

  ok('no update banner at first', !(await p.$('.update-bar')));
  const original = fs.readFileSync(INDEX, 'utf8');
  try {
    fs.writeFileSync(INDEX, original.replace(/assets\/index-[^"]+\.js/, 'assets/index-NEWDEPLOY.js'));
    await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await p.waitForSelector('.update-bar', { timeout: 5000 }).catch(() => {});
    ok('a new deploy shows the update banner', await p.isVisible('.update-bar'));
    await p.click('.update-bar [aria-label="Later"]');
    ok('Later hides it', !(await p.$('.update-bar')));
  } finally {
    fs.writeFileSync(INDEX, original);
  }
  ok('no page errors', errs.length === 0); if (errs.length) console.log(errs);
  await b.close();
})();
