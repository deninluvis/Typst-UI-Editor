// Documents and project files, kept in IndexedDB (localStorage stops at about 5 MB).
// Object stores: docs (by id), files (path → data URL), meta (order = document ids, currentId).
import { newDoc } from './docs.js'

const LEGACY_KEYS = ['docs', 'doc', 'currentId', 'images'] // where localStorage versions kept them

const result = (request) => new Promise((resolve, reject) => {
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => reject(request.error)
})

// Data is only kept once the whole transaction completes; a full disk aborts it.
const finished = (tx) => new Promise((resolve, reject) => {
  tx.oncomplete = () => resolve()
  tx.onabort = () => reject(tx.error ?? new Error('the browser cancelled the save'))
})

function openDb(idb) {
  const request = idb.open('typst-editor', 1)
  request.onupgradeneeded = () => {
    const db = request.result
    db.createObjectStore('docs', { keyPath: 'id' })
    db.createObjectStore('files')
    db.createObjectStore('meta')
  }
  return result(request)
}

async function readAll(db) {
  const tx = db.transaction(['docs', 'files', 'meta'])
  const [docs, paths, urls, order = [], currentId] = await Promise.all([
    result(tx.objectStore('docs').getAll()),
    result(tx.objectStore('files').getAllKeys()),
    result(tx.objectStore('files').getAll()),
    result(tx.objectStore('meta').get('order')),
    result(tx.objectStore('meta').get('currentId')),
  ])
  // A document another tab added is missing from `order` (-1), so it comes first.
  docs.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
  return { docs, files: Object.fromEntries(paths.map((p, i) => [p, urls[i]])), currentId }
}

// Writes only what differs from `saved`, so other tabs' documents are left alone.
function writeDocs(db, saved, docs, currentId) {
  const tx = db.transaction(['docs', 'meta'], 'readwrite')
  const old = new Map(saved.map((d) => [d.id, d]))
  for (const d of docs) {
    if (old.get(d.id) !== d) tx.objectStore('docs').put(d)
    old.delete(d.id)
  }
  for (const id of old.keys()) tx.objectStore('docs').delete(id)
  tx.objectStore('meta').put(docs.map((d) => d.id), 'order')
  tx.objectStore('meta').put(currentId, 'currentId')
  return finished(tx)
}

function writeFiles(db, added, removed) {
  const tx = db.transaction('files', 'readwrite')
  for (const [path, url] of Object.entries(added)) tx.objectStore('files').put(url, path)
  for (const path of removed) tx.objectStore('files').delete(path)
  return finished(tx)
}

function readLegacy(local) {
  const keys = LEGACY_KEYS.filter((key) => local.getItem(key) !== null)
  const parse = (key) => {
    try {
      return JSON.parse(local.getItem(key))
    } catch {
      keys.splice(keys.indexOf(key), 1) // unreadable: leave it where it is
      return null
    }
  }
  const files = parse('images') ?? {}
  let docs = parse('docs') ?? []
  if (!docs.length && local.getItem('doc') !== null) docs = [newDoc(local.getItem('doc'))] // single-document version
  return { docs, files, currentId: local.getItem('currentId'), keys }
}

// Loads everything, moving localStorage data over first. Never rejects: `error` says what went wrong.
export async function openStore(idb, local, fallbackText) {
  const legacy = readLegacy(local)
  let db
  let error = ''
  let stored = { docs: [], files: {} }
  try {
    db = await openDb(idb)
    stored = await readAll(db)
  } catch (e) {
    db = null
    error = `Browser storage could not be opened (${e.message}): saved documents may be missing here and changes are not kept. Reload to try again.`
  }

  // An old version still open in another tab can leave newer text behind, so merge instead of replacing.
  const known = new Map(stored.docs.map((d) => [d.id, d]))
  const moved = legacy.docs.filter((d) => !(known.get(d.id)?.updated >= d.updated))
  const movedIds = new Set(moved.map((d) => d.id))
  let docs = [...moved, ...stored.docs.filter((d) => !movedIds.has(d.id))]
  const files = { ...legacy.files, ...stored.files }
  const wanted = stored.currentId ?? legacy.currentId
  let saved = stored.docs
  if (db && legacy.keys.length) {
    try {
      await writeFiles(db, files, [])
      if (docs.length) await writeDocs(db, saved, docs, wanted)
      saved = docs
      for (const key of legacy.keys) local.removeItem(key) // only now that the copy is safely kept
    } catch (e) {
      error = `Your documents could not be moved to the larger storage (${e.message}). They are still kept in the old one; free some disk space and reload.`
    }
  }
  if (!docs.length) docs = [newDoc(fallbackText)]

  const needDb = () => {
    if (!db) throw new Error('browser storage could not be opened')
    return db
  }

  let next = null
  let running = null
  async function saveQueued() {
    await Promise.resolve() // so `running` is set before this can finish
    try {
      while (next) {
        const job = next
        next = null
        try {
          await writeDocs(needDb(), saved, job.docs, job.currentId)
          saved = job.docs
        } catch (e) {
          if (!next) throw e // else the newer save covers these changes too
        }
      }
    } finally {
      running = null
    }
  }

  return {
    docs,
    files,
    currentId: docs.some((d) => d.id === wanted) ? wanted : docs[0].id,
    error,
    // One save at a time; while one runs only the latest request is kept. Resolves when it is stored.
    saveDocs(docs, currentId) {
      next = { docs, currentId }
      return (running ??= saveQueued())
    },
    saveFiles: async (added, removed = []) => writeFiles(needDb(), added, removed),
    async clear() {
      if (!db) return
      const tx = db.transaction(['docs', 'files', 'meta'], 'readwrite')
      for (const name of tx.objectStoreNames) tx.objectStore(name).clear()
      await finished(tx)
    },
  }
}
