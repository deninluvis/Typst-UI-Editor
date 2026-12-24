import { test } from 'node:test'
import assert from 'node:assert/strict'
import { wordCount } from './stats.js'

test('counts words and skips code lines', () => {
  assert.equal(wordCount('#set text(size: 11pt)\n= My Title\nHello *bold* world.'), 5)
})

test('empty document has zero words', () => {
  assert.equal(wordCount(''), 0)
})
