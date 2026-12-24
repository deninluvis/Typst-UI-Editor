import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MATH_TEMPLATES, SYMBOL_GROUPS } from './math.js'

test('every symbol has a name and a glyph', () => {
  for (const g of SYMBOL_GROUPS) for (const [name, glyph] of g.symbols) assert.ok(name && glyph, `${g.name}: ${name}`)
  assert.ok(SYMBOL_GROUPS.find((g) => g.name === 'Greek').symbols.some(([n]) => n === 'alpha'))
})

test('every template is complete and unique', () => {
  for (const tool of MATH_TEMPLATES) for (const k of ['title', 'label', 'before', 'after', 'placeholder']) assert.equal(typeof tool[k], 'string', `${tool.title}.${k}`)
  assert.equal(new Set(MATH_TEMPLATES.map((x) => x.title)).size, MATH_TEMPLATES.length)
})
