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

const centre = { before: '#align(center)[\n', after: '\n]', placeholder: 'text', lines: true }
const justify = { before: '#[\n#set par(justify: true)\n', after: '\n]', placeholder: 'text', lines: true }

test('line tools put a heading inside, not around its text (cursor or part selected)', () => {
  const doc = '= Test File\n\nBody'
  const want = '#align(center)[\n= Test File\n]\n\nBody'
  assert.equal(wrap(doc, 4, 4, centre).text, want)
  assert.equal(wrap(doc, 2, 6, centre).text, want)
})

test('with only a cursor, a line tool takes the whole paragraph but not the heading above it', () => {
  const doc = '= Title\nfirst line\nsecond line\n\nnext'
  assert.equal(wrap(doc, 12, 12, centre).text, '= Title\n#align(center)[\nfirst line\nsecond line\n]\n\nnext')
})

test('justify over a heading and a paragraph keeps the heading a heading', () => {
  const doc = '= H\nbody text'
  assert.equal(wrap(doc, 0, doc.length, justify).text, '#[\n#set par(justify: true)\n= H\nbody text\n]')
})

test('a selection that ends at the start of a line leaves that line out', () => {
  const doc = 'one\ntwo\nthree'
  assert.equal(wrap(doc, 0, 4, centre).text, '#align(center)[\none\n]\ntwo\nthree')
})

test('on an empty line a line tool inserts its placeholder', () => {
  assert.deepEqual(wrap('a\n\nb', 2, 2, centre), { text: 'a\n#align(center)[\ntext\n]\nb', selStart: 18, selEnd: 22 })
})
