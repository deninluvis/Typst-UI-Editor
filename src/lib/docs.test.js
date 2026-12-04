import { test } from 'node:test'
import assert from 'node:assert/strict'
import { docTitle, loadDocs, newDoc, removeDoc, saveDocs } from './docs.js'

const fakeStorage = (init = {}) => {
  const m = new Map(Object.entries(init))
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }
}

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

test('migrates old single doc', () => {
  const { docs, currentId } = loadDocs(fakeStorage({ doc: '= Old' }), 'fallback')
  assert.equal(docs.length, 1)
  assert.equal(docs[0].text, '= Old')
  assert.equal(currentId, docs[0].id)
})

test('empty storage starts with the fallback text', () => {
  const { docs, currentId } = loadDocs(fakeStorage(), 'fallback')
  assert.deepEqual(docs.map((d) => d.text), ['fallback'])
  assert.equal(currentId, docs[0].id)
})

test('save then load round-trips', () => {
  const s = fakeStorage()
  const docs = [newDoc('a'), newDoc('b')]
  saveDocs(s, docs, docs[1].id)
  assert.deepEqual(loadDocs(s, 'x'), { docs, currentId: docs[1].id })
})

test('unknown currentId falls back to the first doc', () => {
  const s = fakeStorage()
  const docs = [newDoc('a')]
  saveDocs(s, docs, 'gone')
  assert.equal(loadDocs(s, 'x').currentId, docs[0].id)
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
