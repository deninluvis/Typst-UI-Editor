import { test } from 'node:test'
import assert from 'node:assert/strict'
import { docPaths, fileKind, folderFor, fontFamily, insertFor, projectZip, readProjectZip, stillUnsaved } from './project.js'

// A minimal font: offset table with one 'name' table holding the given [nameID, platformID, text] records.
function fakeFont(records) {
  const strings = records.map(([, platform, s]) =>
    platform === 1 ? [...s].map((c) => c.charCodeAt(0)) : [...s].flatMap((c) => [0, c.charCodeAt(0)]))
  const nameLen = 6 + 12 * records.length + strings.reduce((n, s) => n + s.length, 0)
  const buf = new Uint8Array(12 + 16 + nameLen)
  const v = new DataView(buf.buffer)
  v.setUint16(4, 1)
  buf.set([...'name'].map((c) => c.charCodeAt(0)), 12)
  v.setUint32(12 + 8, 28)
  v.setUint16(28 + 2, records.length)
  v.setUint16(28 + 4, 6 + 12 * records.length)
  let at = 0
  records.forEach(([id, platform], i) => {
    const r = 28 + 6 + 12 * i
    v.setUint16(r, platform); v.setUint16(r + 6, id); v.setUint16(r + 8, strings[i].length); v.setUint16(r + 10, at)
    buf.set(strings[i], 28 + 6 + 12 * records.length + at)
    at += strings[i].length
  })
  return buf
}

test('font family: typographic family wins over family, UTF-16 and Mac names both read', () => {
  assert.equal(fontFamily(fakeFont([[1, 3, 'Inter Thin'], [16, 3, 'Inter']])), 'Inter')
  assert.equal(fontFamily(fakeFont([[1, 1, 'Caladea']])), 'Caladea')
  assert.equal(fontFamily(new Uint8Array(4)), null)
})

test('file kinds by extension and folder', () => {
  assert.equal(fileKind('/images/a.PNG'), 'image')
  assert.equal(fileKind('/fonts/a.otf'), 'font')
  assert.equal(fileKind('/refs.bib'), 'source')
  assert.equal(fileKind('/more.yml'), 'source')
  assert.equal(fileKind('/data/people.yaml'), 'data')
  assert.equal(fileKind('/data/t.csv'), 'data')
  assert.equal(fileKind('/chapter.typ'), 'typst')
  assert.equal(fileKind('/x.bin'), 'other')
})

test('upload folders', () => {
  assert.deepEqual(['a.png', 'f.ttf', 'r.bib', 'c.typ', 't.csv', 'p.yml', 'x.bin'].map(folderFor),
    ['/images/', '/fonts/', '/', '/', '/data/', '/data/', '/'])
})

test('insert snippets', () => {
  assert.equal(insertFor('/images/a.png'), '\n#image("/images/a.png", width: 80%)\n')
  assert.equal(insertFor('/refs.bib'), '\n#bibliography("/refs.bib")\n')
  assert.equal(insertFor('/data/t.csv'), '\n#let rows = csv("/data/t.csv")\n#table(columns: rows.first().len(), ..rows.flatten())\n')
  assert.equal(insertFor('/data/d.json'), '\n#let data = json("/data/d.json")\n')
  assert.equal(insertFor('/data/d.yml'), '\n#let data = yaml("/data/d.yml")\n')
  assert.equal(insertFor('/chapter.typ'), '\n#include "/chapter.typ"\n')
  assert.equal(insertFor('/fonts/x.ttf', 'Caladea'), '#set text(font: "Caladea")\n')
})

test('document paths are unique slugs of the titles', () => {
  const docs = [{ id: 'a', text: '= Chapter One\nx' }, { id: 'b', text: '= Chapter One' }, { id: 'c', text: '' }]
  assert.deepEqual(docPaths(docs), { a: '/chapter-one.typ', b: '/chapter-one-2.typ', c: '/untitled.typ' })
})

test('project zip round trip', () => {
  const docs = [{ id: 'a', text: '= Intro\nHi' }]
  const files = { '/images/a.png': 'data:image/png;base64,AAEC', '/refs.bib': 'data:text/plain;base64,QGE=' }
  const back = readProjectZip(projectZip(docs, files))
  assert.deepEqual(back.docs, ['= Intro\nHi'])
  assert.deepEqual(Object.keys(back.files).sort(), ['/images/a.png', '/refs.bib'])
  assert.deepEqual([...back.files['/images/a.png']], [0, 1, 2])
})

test('a .zip that cannot be imported says why', () => {
  assert.throws(() => readProjectZip(new TextEncoder().encode('this is not a zip')), /not a \.zip file, or it is damaged/)
  const good = projectZip([{ id: 'a', text: '= Intro' }], {})
  assert.throws(() => readProjectZip(good.subarray(0, good.length - 30)), /damaged/)
  assert.throws(() => readProjectZip(projectZip([], {})), /no files/)
})

test('a file that was not kept stays unsaved until that same file is saved or deleted', () => {
  const lost = stillUnsaved([], ['/big.bin'], false)
  assert.deepEqual(lost, ['/big.bin'])
  assert.deepEqual(stillUnsaved(lost, ['/small.csv'], true), ['/big.bin'])
  assert.deepEqual(stillUnsaved(lost, ['/big.bin'], false), ['/big.bin'])
  assert.deepEqual(stillUnsaved(lost, ['/big.bin'], true), [])
})
