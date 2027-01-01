// Loaded before every browser test (node -r ./e2e/setup.cjs): each new browser context
// skips the first-visit tour and, when E2E_FONTS names a folder, serves the fonts from there
// instead of the font CDN (for machines without access to it).
const { chromium } = require('playwright')

const FONTS = process.env.E2E_FONTS
const launch = chromium.launch.bind(chromium)
chromium.launch = async (...args) => {
  const browser = await launch(...args)
  const newContext = browser.newContext.bind(browser)
  browser.newContext = async (...opts) => {
    const ctx = await newContext(...opts)
    await ctx.addInitScript(() => localStorage.setItem('toured', '1'))
    if (FONTS) {
      await ctx.route(/cdn\.jsdelivr\.net.*\.(ttf|otf)$/, (r) => r.fulfill({
        path: `${FONTS}/${r.request().url().split('/').pop()}`,
        headers: { 'access-control-allow-origin': '*' }, // the service worker fetches fonts too
      }))
    }
    return ctx
  }
  browser.newPage = async (...opts) => (await browser.newContext(...opts)).newPage()
  return browser
}
