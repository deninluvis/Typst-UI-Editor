import { test } from 'node:test'
import assert from 'node:assert/strict'
import { HISTORY_GAP, HISTORY_MAX, editDoc } from './history.js'

const doc = { id: 'a', text: 'one', updated: 1000 }

test('the first edit keeps the old text as a version', () => {
  const d = editDoc(doc, 'two', 2000)
  assert.equal(d.text, 'two')
  assert.equal(d.updated, 2000)
  assert.deepEqual(d.history, [{ text: 'one', at: 1000 }])
})

test('edits soon after the last version add none', () => {
  const d = editDoc(editDoc(doc, 'two', 2000), 'three', 3000)
  assert.deepEqual(d.history.map((v) => v.text), ['one'])
})

test('an edit after the gap adds a version', () => {
  const d = editDoc(editDoc(doc, 'two', 2000), 'three', 2000 + HISTORY_GAP)
  assert.deepEqual(d.history.map((v) => v.text), ['two', 'one'])
})

test('force keeps the current text even right after a version, and empty text is never kept', () => {
  const d = editDoc(editDoc(doc, 'two', 2000), 'two', 2500, true)
  assert.deepEqual(d.history.map((v) => v.text), ['two', 'one'])
  assert.equal(editDoc({ id: 'b', text: '  ', updated: 1 }, 'x', 2).history, undefined)
})

test('the same text is not kept twice in a row', () => {
  const d = { ...doc, history: [{ text: 'one', at: 500 }] }
  assert.deepEqual(editDoc(d, 'two', 2000 + HISTORY_GAP, true).history, [{ text: 'one', at: 500 }])
})

test(`at most ${HISTORY_MAX} versions are kept, newest first`, () => {
  let d = doc
  for (let i = 0; i < HISTORY_MAX + 5; i++) d = editDoc(d, `v${i}`, (i + 1) * HISTORY_GAP)
  assert.equal(d.history.length, HISTORY_MAX)
  assert.equal(d.history[0].text, `v${HISTORY_MAX + 3}`)
})
