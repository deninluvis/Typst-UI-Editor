const { chromium } = require('playwright');
const fs = require('fs');
const ok = (name, v) => console.log((v ? 'PASS ' : 'FAIL ') + name);
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 900 }, acceptDownloads: true }); const p = await ctx.newPage();
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.goto('http://localhost:4173'); await p.waitForSelector('.pages svg', { timeout: 90000 });
  const setDoc = async (t) => { await p.click('.cm-content'); await p.keyboard.press('Control+a'); await p.keyboard.insertText(t); };
  const compiles = async () => { await p.waitForTimeout(400); await p.waitForSelector('.status:not(.compiling)', { timeout: 20000 }); return !!(await p.$('.status.saved')); };
  const save = async (kind) => { const dl = p.waitForEvent('download'); await p.selectOption('.topbar > select[aria-label="Export"]', kind); const d = await dl; const path = require('os').tmpdir() + '/' + 'out-' + d.suggestedFilename(); await d.saveAs(path); return { name: d.suggestedFilename(), data: fs.readFileSync(path) }; };

  await setDoc('= Introduction\nSome words here for the reader.\n#pagebreak()\n= Methods\nMore text.\n== Details\nEnd.');
  await compiles();
  const stats = await p.$eval('.statusbar .stats', e => e.innerText.replace(/\s+/g, ' '));
  ok('stats: ' + stats, stats.includes('2 pages') && stats.includes('12 words') && stats.includes('characters') && stats.includes('1 min read'));

  // Outline
  await p.click('.sidebar [role=tab]:text("Outline")');
  const items = await p.$$eval('.outline button', bs => bs.map(b => b.textContent));
  ok('outline lists headings', JSON.stringify(items) === '["Introduction","Methods","Details"]');
  await p.click('.outline button:text("Methods")'); await p.waitForTimeout(800);
  const line = await p.$eval('.cm-activeLine', e => e.innerText);
  ok('outline moves the cursor to the heading', line.trim() === '= Methods');
  ok('outline scrolls the preview', (await p.$eval('.preview', e => e.scrollTop)) > 200);

  // Pages
  await p.click('.sidebar [role=tab]:text("Pages")');
  await p.waitForSelector('.thumbs img', { timeout: 30000 }); // slow on CI machines
  const thumbs = await p.$$eval('.thumbs img', is => is.map(i => i.naturalWidth));
  ok(`two page thumbnails (${thumbs})`, thumbs.length === 2 && thumbs.every(w => w > 100));
  await p.$eval('.preview', e => { e.scrollTop = 0; });
  await p.click('[aria-label="Page 2"]'); await p.waitForTimeout(300);
  ok('thumbnail scrolls to its page', (await p.$eval('.preview', e => e.scrollTop)) > 200);

  // Exports
  const zip = await save('png');
  ok('multi-page PNG export is a zip of pages', zip.name.endsWith('-pages.zip') && zip.data.slice(0, 2).toString() === 'PK' && zip.data.includes('Introduction-2.png'));
  const svg = await save('svg');
  ok('SVG export', svg.name === 'Introduction.svg' && svg.data.toString().startsWith('<svg'));
  const html = await save('html');
  ok('web page export', html.name === 'Introduction.html' && html.data.toString().startsWith('<!DOCTYPE html>') && html.data.toString().includes('<title>Introduction</title>'));
  await setDoc('= One page'); await compiles();
  const png = await save('png');
  ok('one-page PNG export at 2x', png.name === 'One_page.png' && png.data.readUInt32BE(16) === 1192 && png.data.readUInt32BE(20) === 1684);

  // Print opens a hidden PDF frame
  await p.selectOption('.topbar > select[aria-label="Export"]', 'print');
  await p.waitForSelector('iframe.print-frame', { state: 'attached', timeout: 10000 }).then(() => ok('print frame created', true), () => ok('print frame created', false));
  ok('no page errors ' + errors.join(' | '), errors.length === 0);
  await b.close();
})();
