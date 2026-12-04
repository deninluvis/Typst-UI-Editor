// Document list kept in localStorage: docs = [{ id, text, updated }], plus the open doc's id.

// Name shown in the sidebar: first heading, else first non-code line, else "Untitled".
export function docTitle(text) {
  const lines = text.split('\n').map((l) => l.trim())
  const heading = lines.find((l) => /^=+\s+\S/.test(l))
  const title = heading ? heading.replace(/^=+\s+/, '') : lines.find((l) => l && !l.startsWith('#') && !l.startsWith('//'))
  return title ? title.slice(0, 40) : 'Untitled'
}

// Not crypto.randomUUID: it is missing on plain-http LAN addresses.
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)

export const newDoc = (text = '') => ({ id: newId(), text, updated: Date.now() })

export function loadDocs(storage, fallbackText) {
  let docs = JSON.parse(storage.getItem('docs') ?? 'null')
  if (!docs?.length) docs = [newDoc(storage.getItem('doc') ?? fallbackText)] // `doc` = single-document version
  const saved = storage.getItem('currentId')
  return { docs, currentId: docs.some((d) => d.id === saved) ? saved : docs[0].id }
}

export function saveDocs(storage, docs, currentId) {
  storage.setItem('docs', JSON.stringify(docs))
  storage.setItem('currentId', currentId)
}

export function removeDoc(docs, id) {
  const left = docs.filter((d) => d.id !== id)
  return left.length ? left : [newDoc()]
}
