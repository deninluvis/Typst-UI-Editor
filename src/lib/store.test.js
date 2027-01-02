import { test } from 'node:test'
import assert from 'node:assert/strict'
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb'
import { newDoc } from './docs.js'
import { openStore } from './store.js'

const memory = (init = {}) => {
  const data = { ...init }
  return { data, getItem: (k) => data[k] ?? null, removeItem: (k) => { delete data[k] } }
}
const texts = (store) => store.docs.map((d) => d.text)

// Runs `fn` while every write is rolled back, as the browser does when the disk or quota is full.
async function withFullDisk(fn) {
  const put = IDBObjectStore.prototype.put
  IDBObjectStore.prototype.put = function (...args) {
    const request = put.apply(this, args)
    this.transaction.abort()
    IDBObjectStore.prototype.put = () => {} // the rest of the aborted transaction
    return request
  }
  try {
    await fn()
  } finally {
    IDBObjectStore.prototype.put = put
  }
}

test('empty storage starts with the fallback text', async () => {
  const s = await openStore(new IDBFactory(), memory(), 'fallback')
  assert.deepEqual(texts(s), ['fallback'])
  assert.equal(s.currentId, s.docs[0].id)
  assert.equal(s.error, '')
})

test('documents and files over 5 MB survive a reload', async () => {
  const idb = new IDBFactory()
  const s = await openStore(idb, memory(), '')
  const docs = [newDoc('a'.repeat(4e6)), newDoc('b'.repeat(4e6))]
  await s.saveDocs(docs, docs[1].id)
  await s.saveFiles({ '/images/big.png': 'x'.repeat(8e6) })
  const again = await openStore(idb, memory(), '')
  assert.deepEqual(again.docs, docs)
  assert.equal(again.currentId, docs[1].id)
  assert.equal(again.files['/images/big.png'].length, 8e6)
})

test('localStorage documents and files are moved over, keeping order and the open document', async () => {
  const idb = new IDBFactory()
  const docs = [newDoc('one'), newDoc('two'), newDoc('three')]
  const local = memory({ docs: JSON.stringify(docs), currentId: docs[1].id, images: '{"/images/a.png":"data:,a"}', settings: '{}' })
  const first = await openStore(idb, local, 'fallback')
  assert.deepEqual(first.docs, docs)
  assert.deepEqual(local.data, { settings: '{}' }) // only what was moved is removed
  const again = await openStore(idb, local, 'fallback')
  assert.deepEqual(again.docs, docs)
  assert.equal(again.currentId, docs[1].id)
  assert.deepEqual(again.files, { '/images/a.png': 'data:,a' })
})

test('the single document of the first version is moved over', async () => {
  const s = await openStore(new IDBFactory(), memory({ doc: '= Old' }), 'fallback')
  assert.deepEqual(texts(s), ['= Old'])
})

test('a failed migration still opens the documents and leaves localStorage alone', async () => {
  const idb = new IDBFactory()
  const local = memory({ docs: JSON.stringify([newDoc('keep me')]), images: '{"/a.png":"data:,a"}' })
  const before = { ...local.data }
  await withFullDisk(async () => {
    const s = await openStore(idb, local, 'fallback')
    assert.deepEqual(texts(s), ['keep me'])
    assert.deepEqual(s.files, { '/a.png': 'data:,a' })
    assert.notEqual(s.error, '')
  })
  assert.deepEqual(local.data, before)
  assert.deepEqual(texts(await openStore(idb, local, 'fallback')), ['keep me']) // the next visit retries
  assert.deepEqual(local.data, {})
})

test('documents left by an old tab are merged, and the newer text wins', async () => {
  const idb = new IDBFactory()
  const [a, b] = [{ id: 'a', text: 'new', updated: 20 }, { id: 'b', text: 'old', updated: 10 }]
  await (await openStore(idb, memory(), '')).saveDocs([a, b], 'a')
  const local = memory({ docs: JSON.stringify([{ ...a, text: 'stale', updated: 5 }, { ...b, text: 'edited', updated: 30 }, { id: 'c', text: 'added', updated: 1 }]) })
  const byId = Object.fromEntries((await openStore(idb, local, '')).docs.map((d) => [d.id, d.text]))
  assert.deepEqual({ a: byId.a, b: byId.b, c: byId.c }, { a: 'new', b: 'edited', c: 'added' })
})

test('unreadable localStorage data is ignored but not deleted', async () => {
  const local = memory({ docs: '[{broken' })
  assert.deepEqual(texts(await openStore(new IDBFactory(), local, 'fallback')), ['fallback'])
  assert.equal(local.data.docs, '[{broken')
})

test('a failed save rejects, keeps the last saved text, and the next save catches up', async () => {
  const idb = new IDBFactory()
  const s = await openStore(idb, memory(), '')
  const [a, b] = [newDoc('a'), newDoc('b')]
  await s.saveDocs([a, b], a.id)
  const a2 = { ...a, text: 'a2' }
  await withFullDisk(() => assert.rejects(s.saveDocs([a2, b], a.id)))
  assert.deepEqual(texts(await openStore(idb, memory(), '')), ['a', 'b'])
  await s.saveDocs([a2, b], b.id)
  assert.deepEqual(texts(await openStore(idb, memory(), '')), ['a2', 'b'])
})

test('quick saves in a row end with the last one, and a removed document stays removed', async () => {
  const idb = new IDBFactory()
  const s = await openStore(idb, memory(), '')
  const [a, b] = [newDoc('a'), newDoc('b')]
  const last = { ...a, text: 'last' }
  await Promise.all([s.saveDocs([a], a.id), s.saveDocs([b, a], b.id), s.saveDocs([last], a.id)])
  assert.deepEqual((await openStore(idb, memory(), '')).docs, [last])
})

test('saving one tab keeps documents added in another', async () => {
  const idb = new IDBFactory()
  const one = await openStore(idb, memory(), '')
  const a = newDoc('a')
  await one.saveDocs([a], a.id)
  const two = await openStore(idb, memory(), '')
  const b = newDoc('b')
  await two.saveDocs([b, a], b.id)
  await one.saveDocs([{ ...a, text: 'a2' }], a.id)
  assert.deepEqual(texts(await openStore(idb, memory(), '')).sort(), ['a2', 'b'])
})

// Two tabs on one storage. `hear` delivers saves to the other tab, as BroadcastChannel does.
async function twoTabs(hear = true) {
  const idb = new IDBFactory()
  const doc = newDoc('base')
  await (await openStore(idb, memory(), '')).saveDocs([doc], doc.id)
  const channels = [{}, {}]
  channels.forEach((c, i) => { c.postMessage = () => hear && setTimeout(() => channels[1 - i].onmessage()) })
  const tabs = await Promise.all(channels.map(async (channel) => {
    const store = await openStore(idb, memory(), '', channel)
    const tab = { store, docs: store.docs, conflicts: 0 }
    store.listen(() => tab.docs, (docs, conflict) => { tab.docs = docs; tab.conflicts += conflict })
    tab.edit = (text) => { tab.docs = tab.docs.map((d) => (d.id === doc.id ? { ...d, text } : d)) }
    tab.save = () => store.saveDocs(tab.docs, doc.id)
    tab.text = () => tab.docs.find((d) => d.id === doc.id)?.text
    return tab
  }))
  await settle()
  return { idb, doc, tabs, stored: async () => texts(await openStore(idb, memory(), '')).sort() }
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 60))

test('a tab shows what another tab saved, so both edits are kept', async () => {
  const { tabs: [one, two], stored } = await twoTabs()
  one.edit('base +1')
  await one.save()
  await settle()
  assert.equal(two.text(), 'base +1')
  assert.ok(two.store.isSaved(two.docs, two.docs[0].id))
  two.edit(`${two.text()} +2`)
  await two.save()
  await settle()
  assert.equal(one.text(), 'base +1 +2')
  assert.deepEqual(await stored(), ['base +1 +2'])
})

for (const hear of [true, false]) {
  test(`unsaved edits to one document in two tabs are both kept (tabs ${hear ? '' : 'do not '}hear each other)`, async () => {
    const { tabs: [one, two], stored } = await twoTabs(hear)
    one.edit('mine')
    two.edit('theirs')
    await two.save()
    await settle()
    assert.equal(one.text(), 'mine') // unsaved text is not replaced
    await one.save()
    await settle()
    assert.deepEqual(await stored(), ['mine', 'theirs'])
    assert.equal(one.conflicts, 1)
    assert.deepEqual(one.docs.map((d) => d.text).sort(), ['mine', 'theirs'])
    await one.save()
    assert.equal((await stored()).length, 2) // no further copies
  })
}

test('a document deleted in one tab goes from the other, unless it has unsaved edits there', async () => {
  const { doc, tabs: [one, two], stored } = await twoTabs()
  const other = newDoc('other')
  one.docs = [other, ...one.docs]
  await one.save()
  await settle()
  assert.equal(two.docs.length, 2)
  two.docs = two.docs.map((d) => (d.id === other.id ? { ...d, text: 'other edited' } : d))
  one.docs = []
  await one.save()
  await settle()
  assert.deepEqual(two.docs.map((d) => d.text), ['other edited'])
  assert.ok(!two.docs.some((d) => d.id === doc.id))
  await two.save()
  assert.deepEqual(await stored(), ['other edited'])
})

test('deleting a document keeps text another tab saved that this tab never saw', async () => {
  const { tabs: [one, two], stored } = await twoTabs(false)
  two.edit('newer')
  await two.save()
  one.docs = [newDoc('left')]
  await one.save()
  assert.deepEqual(await stored(), ['left', 'newer'])
})

test('files can be removed, and a failed file save rejects', async () => {
  const idb = new IDBFactory()
  const s = await openStore(idb, memory(), '')
  await s.saveFiles({ '/a': 'data:,a', '/b': 'data:,b' })
  await s.saveFiles({}, ['/a'])
  await withFullDisk(() => assert.rejects(s.saveFiles({ '/c': 'data:,c' })))
  assert.deepEqual((await openStore(idb, memory(), '')).files, { '/b': 'data:,b' })
})

test('without IndexedDB the old documents open and saving reports the problem', async () => {
  const broken = { open() { throw new Error('blocked') } }
  const local = memory({ docs: JSON.stringify([newDoc('mine')]) })
  const s = await openStore(broken, local, 'fallback')
  assert.deepEqual(texts(s), ['mine'])
  assert.notEqual(s.error, '')
  assert.ok(local.data.docs)
  await assert.rejects(s.saveDocs(s.docs, s.currentId))
  await assert.rejects(s.saveFiles({ '/a': 'data:,a' }))
})

test('clear removes every document and file', async () => {
  const idb = new IDBFactory()
  const s = await openStore(idb, memory(), '')
  await s.saveDocs([newDoc('a')], 'x')
  await s.saveFiles({ '/a': 'data:,a' })
  await s.clear()
  const again = await openStore(idb, memory(), 'fallback')
  assert.deepEqual(texts(again), ['fallback'])
  assert.deepEqual(again.files, {})
})

test('base64 files are stored as bytes and read back as the same data URL', async () => {
  const idb = new IDBFactory()
  const s = await openStore(idb, memory(), '')
  const url = 'data:image/png;base64,iVBORw0KGgo='
  await s.saveFiles({ '/images/a.png': url, '/b.txt': 'data:,plain' })
  const raw = await new Promise((resolve) => {
    idb.open('typst-editor').onsuccess = (e) => {
      e.target.result.transaction('files').objectStore('files').get('/images/a.png').onsuccess = (r) => resolve(r.target.result)
    }
  })
  assert.equal(raw.type, 'image/png')
  assert.deepEqual([...raw.bytes], [137, 80, 78, 71, 13, 10, 26, 10])
  assert.deepEqual((await openStore(idb, memory(), '')).files, { '/images/a.png': url, '/b.txt': 'data:,plain' })
})

test('files saved as base64 text by the previous version are converted to bytes on open', async () => {
  const idb = new IDBFactory()
  await openStore(idb, memory(), '')
  const url = 'data:image/png;base64,iVBORw0KGgo='
  const rawGet = () => new Promise((resolve) => {
    idb.open('typst-editor').onsuccess = (e) => {
      const db = e.target.result
      db.transaction('files').objectStore('files').get('/a.png').onsuccess = (r) => { db.close(); resolve(r.target.result) }
    }
  })
  await new Promise((resolve) => {
    idb.open('typst-editor').onsuccess = (e) => {
      const db = e.target.result
      const tx = db.transaction('files', 'readwrite')
      tx.objectStore('files').put(url, '/a.png')
      tx.oncomplete = () => { db.close(); resolve() }
    }
  })
  const s = await openStore(idb, memory(), '')
  assert.equal(s.files['/a.png'], url)
  assert.equal((await rawGet()).type, 'image/png')
})

test('the bin survives a reload', async () => {
  const idb = new IDBFactory()
  const first = await openStore(idb, memory(), 'x')
  assert.deepEqual(first.bin, [])
  await first.saveBin([{ id: 'a', text: 'gone', updated: 1, deleted: 2 }])
  const again = await openStore(idb, memory(), 'x')
  assert.deepEqual(again.bin, [{ id: 'a', text: 'gone', updated: 1, deleted: 2 }])
})
