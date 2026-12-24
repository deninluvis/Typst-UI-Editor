import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inMath, mathAt, mathTool, symbolTool } from './math.js'

test('inMath: inside and outside dollars', () => {
  const t = 'a $x + y$ b'
  assert.equal(inMath(t, 1), false)
  assert.equal(inMath(t, 5), true)
  assert.equal(inMath(t, 10), false)
})

test('inMath ignores escaped dollars and raw text', () => {
  assert.equal(inMath('cost \\$5 and `$` here', 18), false)
})

test('mathAt returns the equation around the cursor', () => {
  assert.deepEqual(mathAt('a $ x^2 $ b', 5), { from: 2, to: 9, body: ' x^2 ' })
  assert.equal(mathAt('a $x$ b', 0), null)
})

test('mathAt with an unclosed dollar stops at the end of the text', () => {
  assert.deepEqual(mathAt('a $x + y', 5), { from: 2, to: 8, body: 'x + y' })
})

test('template outside math gets its own $…$', () => {
  assert.deepEqual(mathTool({ before: 'sqrt(', after: ')', placeholder: 'x' }, false), { before: '$sqrt(', after: ')$', placeholder: 'x' })
})

test('template inside math is used as is', () => {
  assert.deepEqual(mathTool({ before: 'sqrt(', after: ')', placeholder: 'x' }, true), { before: 'sqrt(', after: ')', placeholder: 'x' })
})

test('symbol inside math is spaced from the previous word', () => {
  assert.deepEqual(symbolTool('alpha', true, 'x'), { before: ' alpha ', after: '', placeholder: '' })
  assert.deepEqual(symbolTool('alpha', true, ' '), { before: 'alpha ', after: '', placeholder: '' })
})

test('symbol outside math gets its own $…$', () => {
  assert.deepEqual(symbolTool('alpha', false, 'x'), { before: '$alpha$', after: '', placeholder: '' })
})
