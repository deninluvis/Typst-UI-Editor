const { chromium } = require('playwright');
const S = __dirname + '/fixtures/';
const ok = (name, v) => console.log((v ? 'PASS ' : 'FAIL ') + name);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.goto('http://localhost:4173'); await p.waitForSelector('.pages svg', { timeout: 90000 });
  const text = () => p.$eval('.cm-content', el => el.innerText.replace(/​/g, '').trim());
  const setDoc = async (t) => { await p.click('.cm-content'); await p.keyboard.press('Control+a'); await p.keyboard.insertText(t); };
  const compiles = async () => { await p.waitForTimeout(400); await p.waitForSelector('.status:not(.compiling)', { timeout: 20000 }); return !!(await p.$('.status.saved')); };
  const errText = () => p.$eval('.preview .error', e => e.innerText).catch(() => '');
  const check = async (name) => ok(name + ((await compiles()) ? '' : ': ' + await errText()), await p.$('.status.saved'));
  const upload = async (file) => { const fc = p.waitForEvent('filechooser'); await p.click('[aria-label="Add sources (.bib or .yml)"]'); await (await fc).setFiles(S + file); await p.waitForTimeout(300); };

  ok('cite picker says no sources', !!(await p.$('select[aria-label="No sources yet"]')));
  ok('no bibliography picker without sources', !(await p.$('select[aria-label="Bibliography"]')));
  await upload('refs.bib');
  const keys = await p.$$eval('select[aria-label="Cite"] option:not([disabled])', os => os.map(o => o.value));
  ok('cite picker lists BibTeX keys', JSON.stringify(keys) === '["knuth84","lamport94"]');
  await setDoc('As shown by '); await p.keyboard.press('Control+End');
  await p.selectOption('select[aria-label="Cite"]', 'knuth84');
  await p.keyboard.insertText('.\n');
  await p.selectOption('select[aria-label="Bibliography"]', 'ieee');
  const t = await text();
  ok('citation and bibliography inserted', t.includes('As shown by @knuth84.') && t.includes('#bibliography("/refs.bib", style: "ieee")'));
  await check('cited document compiles');

  const styles = await p.$$eval('select[aria-label="Bibliography"] option:not([disabled])', os => os.map(o => o.value));
  for (const s of styles) { await setDoc(`See @knuth84 and @lamport94.\n#bibliography("/refs.bib", style: "${s}")`); await check(`style ${s} compiles`); }

  await upload('more.yml');
  const keys2 = await p.$$eval('select[aria-label="Cite"] option:not([disabled])', os => os.map(o => o.value));
  ok('Hayagriva keys added', keys2.includes('typst') && keys2.length === 3);
  await setDoc('@typst @knuth84\n'); await p.keyboard.press('Control+End');
  await p.selectOption('select[aria-label="Bibliography"]', 'apa');
  ok('bibliography uses both files', (await text()).includes('#bibliography(("/refs.bib", "/more.yml"), style: "apa")'));
  await check('two source files compile');

  await p.reload(); await p.waitForSelector('.pages svg', { timeout: 90000 });
  await check('sources survive a reload');
  ok('keys after reload', (await p.$$('select[aria-label="Cite"] option:not([disabled])')).length === 3);
  ok('no page errors ' + errors.join(' | '), errors.length === 0);
  await b.close();
})();
