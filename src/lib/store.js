// Documents and project files, kept in IndexedDB (localStorage stops at about 5 MB).
// Object stores: docs (by id), files (path → { type, bytes }, or an older data URL string), meta (order = document ids, currentId).
import { newDoc } from './docs.js'
import { bytesDataUrl, dataUrlBytes } from './files.js'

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
  const [docs, paths, urls, order = [], currentId, bin = []] = await Promise.all([
    result(tx.objectStore('docs').getAll()),
    result(tx.objectStore('files').getAllKeys()),
    result(tx.objectStore('files').getAll()),
    result(tx.objectStore('meta').get('order')),
    result(tx.objectStore('meta').get('currentId')),
    result(tx.objectStore('meta').get('bin')),
  ])
  // A document another tab added is missing from `order` (-1), so it comes first.
  docs.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
  const asText = paths.filter((p, i) => typeof urls[i] === 'string' && BASE64.test(urls[i])) // from before bytes were kept
  return { docs, files: Object.fromEntries(paths.map((p, i) => [p, fromStored(urls[i])])), asText, currentId, bin }
}

const byId = (docs) => new Map(docs.map((d) => [d.id, d]))

// Writes only what differs from `saved`, so other tabs' documents are left alone. Text that another tab
// stored since `saved` was read is never lost: it is kept as a copy, or not deleted.
async function writeDocs(db, saved, docs, currentId) {
  const tx = db.transaction(['docs', 'meta'], 'readwrite')
  const store = tx.objectStore('docs')
  const base = byId(saved)
  const now = byId(docs)
  const changed = [...new Set([...base.keys(), ...now.keys()])].filter((id) => base.get(id) !== now.get(id))
  const stored = await Promise.all(changed.map((id) => result(store.get(id))))
  let conflict = false
  changed.forEach((id, i) => {
    const mine = now.get(id)
    const theirs = stored[i]
    const clash = theirs && theirs.text !== base.get(id)?.text && theirs.text !== mine?.text
    conflict ||= !!clash
    if (mine) {
      if (clash) store.put({ ...newDoc(theirs.text), updated: theirs.updated })
      store.put(mine)
    } else if (!clash) store.delete(id)
  })
  tx.objectStore('meta').put(docs.map((d) => d.id), 'order')
  tx.objectStore('meta').put(currentId, 'currentId')
  await finished(tx)
  return { changed: changed.length > 0, conflict }
}

// Brings what other tabs `stored` into this tab's `docs`, except where this tab has changes since `saved`.
// Those keep their old base in the returned `saved`, so that writeDocs still sees the conflict.
function mergeStored(docs, saved, stored) {
  const local = byId(docs)
  const base = byId(saved)
  const unsaved = (id) => local.get(id) !== base.get(id)
  const fresh = stored.map((d) => (base.get(d.id)?.text === d.text ? base.get(d.id) : d))
  const freshById = byId(fresh)
  return {
    docs: [
      ...fresh.filter((d) => !local.has(d.id) && !base.has(d.id)),
      ...docs.map((d) => (unsaved(d.id) ? d : freshById.get(d.id))).filter(Boolean),
    ],
    saved: fresh.map((d) => (unsaved(d.id) ? base.get(d.id) : d)).filter(Boolean),
  }
}

// Bytes take a quarter less room than base64 text. The app itself keeps data URLs.
const BASE64 = /^data:([^;,]*);base64,/
const toStored = (url) => (BASE64.test(url) ? { type: BASE64.exec(url)[1], bytes: dataUrlBytes(url) } : url)
const fromStored = (v) => (typeof v === 'string' ? v : bytesDataUrl(v.bytes, v.type))

function writeFiles(db, added, removed) {
  const tx = db.transaction('files', 'readwrite')
  for (const [path, url] of Object.entries(added)) tx.objectStore('files').put(toStored(url), path)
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
// `channel` (a BroadcastChannel) tells other tabs about saves.
export async function openStore(idb, local, fallbackText, channel) {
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
  // Space saving only: if it fails, the text copies still work.
  if (db && stored.asText?.length) await writeFiles(db, Object.fromEntries(stored.asText.map((p) => [p, files[p]])), []).catch(() => {})
  if (!docs.length) docs = [newDoc(fallbackText)]

  const needDb = () => {
    if (!db) throw new Error('browser storage could not be opened')
    return db
  }

  const openId = docs.some((d) => d.id === wanted) ? wanted : docs[0].id
  let savedId = openId
  const isSaved = (list, id) => {
    const base = byId(saved)
    return id === savedId && list.length === saved.length && list.every((d) => base.get(d.id) === d)
  }

  let next = null
  let running = null
  let listener = null // { getDocs, onDocs }

  // Reads what other tabs stored. `conflict`: this tab's own save just met another tab's text.
  async function pull(conflict = false) {
    if (!db || !listener) return
    let stored
    do { // a save meanwhile would make `saved` out of date
      await running?.catch(() => {})
      stored = (await readAll(db)).docs
    } while (running)
    const merged = mergeStored(listener.getDocs(), saved, stored)
    saved = merged.saved
    listener.onDocs(merged.docs, conflict)
  }
  // A failed read is harmless: the next save still finds the conflict.
  const tryPull = (conflict) => pull(conflict).catch(() => {})
  if (channel) channel.onmessage = () => tryPull()

  async function saveQueued() {
    await Promise.resolve() // so `running` is set before this can finish
    try {
      while (next) {
        const job = next
        next = null
        try {
          needDb()
          if (isSaved(job.docs, job.currentId)) continue // also stops tabs from answering each other forever
          const { changed, conflict } = await writeDocs(db, saved, job.docs, job.currentId)
          saved = job.docs
          savedId = job.currentId
          if (changed) channel?.postMessage('saved')
          if (conflict) tryPull(true)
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
    bin: stored.bin ?? [], // deleted documents, { ...doc, deleted }
    async saveBin(bin) {
      const tx = needDb().transaction('meta', 'readwrite')
      tx.objectStore('meta').put(bin, 'bin')
      await finished(tx)
    },
    currentId: openId,
    error,
    isSaved,
    // `onDocs(docs, conflict)` gets the new list when another tab changed something; `getDocs` returns this tab's.
    listen(getDocs, onDocs) {
      listener = { getDocs, onDocs }
      tryPull() // anything saved while this tab was loading
      return () => { listener = null }
    },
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
