import { useEffect, useRef } from 'react'
import { RotateCcw, X } from 'lucide-react'
import { wordCount } from '../lib/stats.js'

// Earlier versions of the open document, newest first, each with a Restore button.
export default function HistoryDialog({ open, doc, onRestore, onClose }) {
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
              <pre>{v.text.slice(0, 2000)}{v.text.length > 2000 ? '\n…' : ''}</pre>
            </details>
            <button className="link" onClick={() => { ref.current.close(); onRestore(v.text) }}><RotateCcw size={14} /> Restore</button>
          </li>
        ))}
      </ul>
    </dialog>
  )
}
