import { test } from 'node:test'
import assert from 'node:assert/strict'
import { entryScript, newVersionReady } from './update.js'

const html = (name) => `<!doctype html><head><script type="module" crossorigin src="./assets/${name}"></script></head>`

test('finds the hashed app script in a page', () => {
  assert.equal(entryScript(html('index-AbC_12.js')), 'index-AbC_12.js')
  assert.equal(entryScript('<script type="module" src="/src/main.jsx"></script>'), null)
})

test('a different app script on the server means a new version', async () => {
  const serve = (name) => async () => ({ ok: true, text: async () => html(name) })
  assert.equal(await newVersionReady('index-old.js', serve('index-new.js')), true)
  assert.equal(await newVersionReady('index-old.js', serve('index-old.js')), false)
})

test('offline, an error page or a dev build is not a new version', async () => {
  assert.equal(await newVersionReady('index-old.js', async () => { throw new TypeError('offline') }), false)
  assert.equal(await newVersionReady('index-old.js', async () => ({ ok: false, text: async () => '' })), false)
  assert.equal(await newVersionReady(null, async () => ({ ok: true, text: async () => html('index-new.js') })), false)
})
