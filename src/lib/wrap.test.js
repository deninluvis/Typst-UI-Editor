import { test } from 'node:test'
import assert from 'node:assert/strict'
import { wrap } from './wrap.js'

const bold = { before: '*', after: '*', placeholder: 'bold' }

test('wraps the selection and keeps it selected', () => {
  assert.deepEqual(wrap('a big cat', 2, 5, bold), { text: 'a *big* cat', selStart: 3, selEnd: 6 })
})

test('inserts and selects the placeholder when nothing is selected', () => {
  assert.deepEqual(wrap('ab', 1, 1, bold), { text: 'a*bold*b', selStart: 2, selEnd: 6 })
})
