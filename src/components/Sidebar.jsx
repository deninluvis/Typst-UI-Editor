import { Plus, Trash2 } from 'lucide-react'
import { docTitle } from '../lib/docs.js'

export default function Sidebar({ docs, currentId, onSelect, onNew, onDelete }) {
  const sorted = [...docs].sort((a, b) => b.updated - a.updated)
  return (
    <aside className="sidebar" aria-label="Documents">
      <div className="sidebar-head">
        <span>Documents</span>
        <button className="tool" title="New document" aria-label="New document" onClick={onNew}><Plus size={16} /></button>
      </div>
      <ul>
        {sorted.map((d) => (
          <li key={d.id} className={d.id === currentId ? 'current' : ''}>
            <button className="doc" aria-current={d.id === currentId} onClick={() => onSelect(d.id)}>
              <span className="doc-title">{docTitle(d.text)}</span>
              <span className="doc-date">{new Date(d.updated).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span>
            </button>
            <button className="tool delete" title="Delete document" aria-label={`Delete ${docTitle(d.text)}`} onClick={() => onDelete(d.id)}>
              <Trash2 size={15} />
            </button>
          </li>
        ))}
      </ul>
    </aside>
  )
}
