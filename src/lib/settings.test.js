import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SETTINGS_DEFAULTS, formatSize, loadSettings, newDocText, saveSettings, storageUsage } from './settings.js'
import { readSetup } from './pageSetup.js'

const memory = (init = {}) => {
  const data = { ...init }
  return {
    getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = String(v) },
    get length() { return Object.keys(data).length }, key: (i) => Object.keys(data)[i], data,
  }
}

test('missing, broken or partial settings fall back to defaults', () => {
  assert.deepEqual(loadSettings(memory()), SETTINGS_DEFAULTS)
  assert.deepEqual(loadSettings(memory({ settings: '{not json' })), SETTINGS_DEFAULTS)
  const s = loadSettings(memory({ settings: JSON.stringify({ theme: 'dark', newDoc: { paper: 'a5' } }) }))
  assert.equal(s.theme, 'dark')
  assert.equal(s.newDoc.paper, 'a5')
  assert.equal(s.newDoc.font, SETTINGS_DEFAULTS.newDoc.font)
  assert.equal(s.lineNumbers, true)
})

test('settings round trip', () => {
  const m = memory()
  saveSettings(m, { ...SETTINGS_DEFAULTS, editorFontSize: 18 })
  assert.equal(loadSettings(m).editorFontSize, 18)
})

test('new documents are blank with the standard setup, else start with the managed #set block', () => {
  assert.equal(newDocText(SETTINGS_DEFAULTS.newDoc), '')
  const text = newDocText({ paper: 'us-letter', font: 'New Computer Modern', size: 12, lang: 'de' })
  const setup = readSetup(text)
  assert.deepEqual([setup.paper, setup.font, setup.size, setup.lang], ['us-letter', 'New Computer Modern', 12, 'de'])
})

test('storage usage by area, counted in characters', () => {
  const docs = [{ id: 'a', text: 'x'.repeat(100) }, { id: 'b', text: 'x'.repeat(20) }]
  const used = storageUsage(docs, { '/a.png': 'y'.repeat(50) }, memory({ settings: '{}', split: '50' }))
  assert.deepEqual(used, { documents: 120, files: 50, other: 17, total: 187 })
})

test('sizes are shown in the unit that fits', () => {
  assert.deepEqual([0, 10, 2048, 5.5 * 1024 ** 2, 3 * 1024 ** 3].map(formatSize), ['0 KB', 'under 1 KB', '2 KB', '5.5 MB', '3.0 GB'])
})

test('base64 project files count as the bytes they are stored as', () => {
  const used = storageUsage([], { '/a.png': 'data:image/png;base64,' + 'A'.repeat(400) }, memory())
  assert.equal(used.files, 300)
})
