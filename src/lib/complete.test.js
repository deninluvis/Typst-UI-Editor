import { test } from 'node:test'
import assert from 'node:assert/strict'
import { completionsAt, hoverAt, ownNames } from './complete.js'
import { TYPST_DOCS } from '../data/typstDocs.js'

test('names the document defines with #let', () => {
  assert.deepEqual(ownNames('#let title = [A]\n#let greet(name) = [Hi]\n#let (a, b) = (1, 2)\n  let inner = 3'), ['title', 'greet', 'inner'])
})

test('completes after # with built-ins and own names', () => {
  const text = '#let greeting = 1\n#gre'
  const r = completionsAt(text, text.length)
  assert.equal(r.from, text.length - 3)
  assert.ok(r.options.some((o) => o.label === 'greeting'))
  const r2 = completionsAt('#te', 3)
  assert.ok(r2.options.some((o) => o.label === 'text' && o.detail === TYPST_DOCS.text[0]))
})

test('completes dotted names such as calc.round', () => {
  const r = completionsAt('#calc.ro', 8)
  assert.equal(r.from, 1)
  assert.ok(r.options.some((o) => o.label === 'calc.round'))
})

test('no completion in plain prose or without a prefix', () => {
  assert.equal(completionsAt('some text', 9), null)
  assert.equal(completionsAt('#', 1), null)
})

test('hover help for a known function under the cursor', () => {
  const text = 'A #rect(width: 1cm) here'
  const h = hoverAt(text, 4)
  assert.deepEqual([h.from, h.to, h.name], [3, 7, 'rect'])
  assert.equal(h.signature, TYPST_DOCS.rect[0])
  assert.equal(hoverAt(text, 0), null)
  assert.equal(hoverAt('plain text here', 7), null) // prose words are not code
  assert.equal(hoverAt('#set text(size: 2pt)', 6).name, 'text')
  assert.equal(hoverAt('#calc.round(x)', 8).name, 'calc.round')
})

test('every documented entry has a signature and a description', () => {
  for (const [name, [sig, doc]] of Object.entries(TYPST_DOCS)) assert.ok(sig.startsWith(name) && doc.length > 10, name)
  assert.ok(Object.keys(TYPST_DOCS).length >= 60)
})
