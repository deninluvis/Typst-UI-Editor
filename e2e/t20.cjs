const { chromium, devices } = require('playwright');
const ok = (name, v) => console.log((v ? 'PASS ' : 'FAIL ') + name);
const text = (p) => p.$eval('.cm-content', el => el.innerText.replace(/\u200b/g, ''));
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:4173'); await p.waitForSelector('.pages svg', { state: 'attached', timeout: 90000 });
  const settle = async () => { await p.waitForTimeout(600); await p.waitForSelector('.status:not(.compiling)', { timeout: 30000 }); return !!(await p.$('.status.saved')); };
  // Left edge of the heading's text on the page, in page units: the first glyph group.
  const headingX = () => p.$eval('.pages svg', (svg) => {
    const page = svg.querySelector('g.typst-page');
    const glyph = page.querySelector('use, path[d]');
    const box = glyph.getBoundingClientRect(), pageBox = page.getBoundingClientRect();
    return (box.left - pageBox.left) / pageBox.width;
  });
  const body = 'This is a long paragraph of body text that runs over several lines so that justification makes a visible difference to both edges of the text block.';
  await p.click('.cm-content'); await p.keyboard.press('Control+a'); await p.keyboard.insertText(`= Test File\n\n${body}`);
  await settle();
  await p.click('[role=tab]:text("Preview")'); const before = await headingX(); await p.click('[role=tab]:text("Edit")');

  // Cursor on the heading, tap Align centre (as on the phone)
  await p.click('.cm-line >> nth=0'); await p.keyboard.press('End');
  await p.click('[aria-label="Align centre"]');
  ok('Align centre puts the heading inside #align', (await text(p)).startsWith('#align(center)[\n= Test File\n]'));
  ok('it compiles', await settle());
  await p.click('[role=tab]:text("Preview")'); const after = await headingX(); await p.click('[role=tab]:text("Edit")');
  ok(`the heading moved to the centre (${before.toFixed(2)} → ${after.toFixed(2)})`, after > before + 0.2);
  ok('it is still a heading (Outline lists it)', await (async () => { await p.click('[aria-label="Documents"]'); await p.click('[role=tab]:text("Outline")'); const t = await p.$eval('.outline', e => e.innerText); await p.click('[aria-label="Documents"]'); return t.includes('Test File'); })());

  // Cursor in the paragraph, tap Justify
  await p.click('.cm-line >> text=/long paragraph/'); await p.click('[aria-label="Justify"]');
  const t = await text(p);
  ok('Justify wraps the whole paragraph in a scoped set rule', t.includes(`#[\n#set par(justify: true)\n${body}\n]`));
  ok('it compiles', await settle());

  // Select everything, Justify then Align centre
  await p.click('.cm-content'); await p.keyboard.press('Control+a'); await p.keyboard.insertText(`= Test File\n${body}`);
  await p.keyboard.press('Control+a'); await p.click('[aria-label="Justify"]'); await p.click('[aria-label="Align centre"]');
  ok('justify and centre together compile', await settle());
  ok('no page errors', errs.length === 0); if (errs.length) console.log(errs);
  await b.close();
})();
