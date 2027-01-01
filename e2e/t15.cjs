const { chromium } = require('playwright');
const fs = require('fs');
const ok = (name, v) => console.log((v ? 'PASS ' : 'FAIL ') + name);
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1400, height: 900 }, colorScheme: 'dark', acceptDownloads: true }); const p = await ctx.newPage();
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  const dialogs = []; p.on('dialog', d => { dialogs.push(d.type()); d.accept(); });
  await p.goto('http://localhost:4173'); await p.waitForSelector('.pages svg', { timeout: 90000 });
  const text = () => p.$eval('.cm-content', el => el.innerText.replace(/​/g, '').trim());
  const setDoc = async (t) => { await p.click('.cm-content'); await p.keyboard.press('Control+a'); await p.keyboard.insertText(t); };
  const bg = () => p.$eval('body', e => getComputedStyle(e).backgroundColor);
  const open = async () => { await p.click('[aria-label="Settings"]'); await p.waitForSelector('dialog.settings[open]'); };
  const close = () => p.click('dialog.settings >> text=Done');
  const sel = (label, v) => p.selectOption(`dialog.settings select[aria-label="${label}"]`, String(v));
  const tick = (label, on) => p.setChecked(`dialog.settings label:has-text("${label}") input`, on);

  // Appearance
  ok('system theme follows the dark system', (await bg()) === 'rgb(22, 23, 26)');
  await open(); await sel('Theme', 'light');
  ok('light theme overrides a dark system', (await bg()) === 'rgb(255, 255, 255)');
  await sel('Theme', 'dark'); ok('dark theme', (await bg()) === 'rgb(22, 23, 26)');
  await sel('Editor text size', 18);
  await tick('Show line numbers', false); await tick('Wrap long lines', false);
  await close();
  ok('editor text size', (await p.$eval('.cm-editor', e => getComputedStyle(e).fontSize)) === '18px');
  ok('line numbers hidden', !(await p.isVisible('.cm-lineNumbers')));
  ok('wrapping off', !(await p.$('.cm-content.cm-lineWrapping')));
  await open(); await tick('Wrap long lines', true); await close();
  ok('wrapping back on', !!(await p.$('.cm-content.cm-lineWrapping')));

  // Settings survive a reload
  await p.reload(); await p.waitForSelector('.pages svg', { timeout: 90000 });
  ok('settings kept after reload', (await p.$eval('html', e => e.dataset.theme)) === 'dark' && (await p.$eval('.cm-editor', e => getComputedStyle(e).fontSize)) === '18px');

  // Preview delay
  await open(); await sel('Preview delay', 2000); await close();
  await setDoc('= Delay test'); await p.waitForTimeout(1000);
  ok('preview waits for the delay', !!(await p.$('.status.compiling')));
  await p.waitForTimeout(2500); ok('then compiles', !!(await p.$('.status.saved')));
  await open(); await sel('Preview delay', 300); await close();

  // Autosave off: changes are kept only with Ctrl+S, and leaving warns
  await open(); await tick('Autosave in this browser', false); await close();
  await setDoc('= Not kept'); await p.waitForTimeout(800);
  ok('status shows unsaved', !!(await p.$('.status.unsaved')));
  await p.reload(); await p.waitForSelector('.pages svg', { timeout: 90000 });
  ok('leaving warned', dialogs.includes('beforeunload'));
  ok('unsaved change was not kept', !(await text()).includes('Not kept'));
  await setDoc('= Kept with save'); await p.keyboard.press('Control+s'); await p.waitForTimeout(800);
  ok('Ctrl+S keeps it', !(await p.$('.status.unsaved')));
  await p.reload(); await p.waitForSelector('.pages svg', { timeout: 90000 });
  ok('saved change kept after reload', (await text()).includes('Kept with save'));
  await open(); await tick('Autosave in this browser', true); await close();

  // New documents use the defaults
  await open(); await sel('New document paper', 'us-letter'); await sel('New document font', 'New Computer Modern'); await sel('New document language', 'de'); await close();
  await p.click('.sidebar [aria-label="New document"]'); await p.waitForTimeout(800);
  const t = await text();
  ok('new document has the default setup', t.includes('paper: "us-letter"') && t.includes('font: "New Computer Modern"') && t.includes('lang: "de"'));
  await p.waitForSelector('.status:not(.compiling)'); ok('new document compiles', !!(await p.$('.status.saved')));

  // Storage, shortcuts, about
  await open();
  const usage = await p.$eval('dialog.settings [aria-label="Storage used"]', e => e.innerText);
  ok('storage usage shown', /Documents\s+(\d+|under 1) KB/.test(usage) && usage.includes('Total'));
  ok('shortcuts listed', (await p.$$('dialog.settings .shortcuts tr')).length >= 10);
  ok('version shown', (await p.$eval('dialog.settings [aria-label="App version"]', e => e.textContent)).match(/^\d+\.\d+\.\d+ \(\w+\)$/) !== null); // e.g. 1.4.0 (abc1234)
  ok('links', (await p.$$eval('dialog.settings a', as => as.map(a => a.href))).join() === 'https://typst.app/docs,https://github.com/deninluvis/Typst-UI-Editor');
  const dl = p.waitForEvent('download'); await p.click('dialog.settings >> text=Export everything'); const d = await dl;
  await d.saveAs(require('os').tmpdir() + '/' + 'everything.zip'); ok('export everything', fs.readFileSync(require('os').tmpdir() + '/' + 'everything.zip').slice(0, 2).toString() === 'PK');
  await p.screenshot({ path: require('os').tmpdir() + '/screenshot-settings.png' });

  // Clear all data
  await Promise.all([p.waitForEvent('load'), p.click('dialog.settings >> text=Clear all data')]);
  await p.waitForSelector('.pages svg', { timeout: 90000 });
  ok('clear asked first', dialogs.includes('confirm'));
  ok('data cleared: back to the welcome document and default theme', (await p.$$('.sidebar li')).length === 1 && !(await p.$eval('html', e => e.dataset.theme)));
  ok('no page errors ' + errors.join(' | '), errors.length === 0);
  await b.close();
})();
