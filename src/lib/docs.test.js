import { test } from 'node:test'
import assert from 'node:assert/strict'
import { docTitle, newDoc, removeDoc } from './docs.js'

test('title from first heading', () => assert.equal(docTitle('#set x\n= Hello world\n'), 'Hello world'))
test('title of empty doc', () => assert.equal(docTitle(''), 'Untitled'))
test('title from first text line', () => assert.equal(docTitle('#set x\njust text'), 'just text'))
test('title is at most 40 chars', () => assert.equal(docTitle('x'.repeat(60)).length, 40))

test('newDoc has id, text and timestamp', () => {
  const d = newDoc('hi')
  assert.equal(d.text, 'hi')
  assert.ok(d.id && typeof d.updated === 'number')
  assert.notEqual(newDoc().id, d.id)
})

test('removing a doc keeps the others', () => {
  const [a, b] = [newDoc('a'), newDoc('b')]
  assert.deepEqual(removeDoc([a, b], a.id), [b])
})

test('deleting last doc leaves a blank one', () => {
  const d = newDoc('a')
  const left = removeDoc([d], d.id)
  assert.equal(left.length, 1)
  assert.equal(left[0].text, '')
  assert.notEqual(left[0].id, d.id)
})
