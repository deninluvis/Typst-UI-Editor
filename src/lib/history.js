// Earlier versions of a document: doc.history = [{ text, at }], newest first. Stored with the document.
export const HISTORY_GAP = 10 * 60 * 1000 // at most one version per 10 minutes of editing
export const HISTORY_MAX = 20

// The document with `text`, keeping its previous text as a version when the last one is older than the gap
// (or always, with `force`).
export function editDoc(doc, text, now, force = false) {
  const last = doc.history?.[0]
  const keep = doc.text.trim() && last?.text !== doc.text && (force || !last || now - last.at >= HISTORY_GAP)
  const history = keep ? [{ text: doc.text, at: doc.updated }, ...(doc.history ?? [])].slice(0, HISTORY_MAX) : doc.history
  return { ...doc, text, updated: now, ...(history && { history }) }
}
