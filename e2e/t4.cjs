const { chromium } = require('playwright');
const fs = require('fs');
const ok = (name, v) => console.log((v ? 'PASS ' : 'FAIL ') + name);
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ acceptDownloads: true });
  // context.route also sees requests made by the service worker
  const p = await ctx.newPage();
  await p.goto('http://localhost:4173'); await p.waitForSelector('.pages svg', { timeout: 90000 });
  const manifest = await p.$eval('link[rel=manifest]', l => l.href).catch(() => null);
  ok('manifest linked', !!manifest);
  if (manifest) { const m = await (await p.request.get(manifest)).json(); ok('manifest valid', m.name === 'Typst Editor' && m.icons.length === 3); }
  const sw = await p.evaluate(() => navigator.serviceWorker?.getRegistration().then(r => !!r)).catch(() => false);
  ok('service worker registered', !!sw);
  if (!sw) return b.close();
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.reload(); await p.waitForSelector('.pages svg', { timeout: 90000 });
  ok('controlled after reload', await p.evaluate(() => !!navigator.serviceWorker.controller));
  await p.waitForTimeout(1500);
  await ctx.unroute(/cdn\.jsdelivr\.net/);
  await ctx.setOffline(true);
  await p.reload(); await p.waitForSelector('.pages svg', { timeout: 90000 }).then(() => ok('offline reload renders', true), () => ok('offline reload renders', false));
  const dl = p.waitForEvent('download', { timeout: 30000 }); await p.click('.primary');
  ok('offline PDF', fs.readFileSync(await (await dl).path()).subarray(0, 5).toString() === '%PDF-');
  await b.close();
})();
