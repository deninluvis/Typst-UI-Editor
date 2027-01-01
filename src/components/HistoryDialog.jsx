import { useEffect, useRef } from 'react'
import { RotateCcw, X } from 'lucide-react'
import { wordCount } from '../lib/stats.js'
import { lineDiff } from '../lib/diff.js'

// What restoring would undo: lines added since the version (+) and lines it had that are gone now (−).
function Changes({ before, after }) {
  const changed = lineDiff(before, after).filter((d) => d.type !== 'same')
  if (!changed.length) return <p className="packages-note">Same as the current text.</p>
  return (
    <pre className="diff" aria-label="Changes since this version">
      {changed.slice(0, 200).map((d, i) => <span key={i} className={d.type}>{d.type === 'add' ? '+ ' : '− '}{d.line}{'\n'}</span>)}
      {changed.length > 200 ? `… ${changed.length - 200} more changed lines` : ''}
    </pre>
  )
}

// Earlier versions of the open document, newest first, each with a Restore button.
export default function HistoryDialog({ open, doc, current = '', onRestore, onClose }) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  const versions = doc.history ?? []

  return (
    <dialog ref={ref} className="setup history" aria-labelledby="history-title" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <header>
        <h2 id="history-title">Version history</h2>
        <button className="tool" aria-label="Close" title="Close" onClick={onClose}><X size={18} /></button>
      </header>
      <p className="packages-note">
        {versions.length
          ? 'A version is kept every 10 minutes while you write. Restoring keeps the current text as a version too, and Ctrl+Z undoes it.'
          : 'No earlier versions yet. One is kept every 10 minutes while you write.'}
      </p>
      <ul className="history-list" aria-label="Versions">
        {versions.map((v) => (
          <li key={v.at}>
            <details>
              <summary>
                <b>{new Date(v.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</b>
                <span>{wordCount(v.text)} words</span>
              </summary>
              <Changes before={v.text} after={current} />
            </details>
            <button className="link" onClick={() => { ref.current.close(); onRestore(v.text) }}><RotateCcw size={14} /> Restore</button>
          </li>
        ))}
      </ul>
    </dialog>
  )
}
