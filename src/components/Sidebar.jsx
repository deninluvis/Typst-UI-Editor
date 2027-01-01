import { useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { docTitle } from '../lib/docs.js'
import { pageBoxes, rasterPage } from '../lib/pages.js'
import { notesOf } from '../lib/notes.js'

const TABS = ['Documents', 'Outline', 'Notes', 'Pages']

// Small page images, made only while the Pages tab is open.
function PageThumbs({ svg, onPage }) {
  const [urls, setUrls] = useState([])
  useEffect(() => {
    let live = true
    const made = []
    const t = setTimeout(async () => {
      for (const box of pageBoxes(svg)) {
        const blob = await rasterPage(svg, box, 0.4).catch(() => null)
        if (!live) return
        made.push(blob ? URL.createObjectURL(blob) : '')
      }
      setUrls(made)
    }, 300)
    return () => { live = false; clearTimeout(t); made.forEach((u) => u && URL.revokeObjectURL(u)) }
  }, [svg])
  if (!svg) return <p className="sidebar-empty">No pages yet.</p>
  return (
    <ol className="thumbs" aria-label="Pages">
      {urls.map((url, i) => (
        <li key={i}>
          <button onClick={() => onPage(i)} aria-label={`Page ${i + 1}`}>
            {url && <img src={url} alt="" />}
            <span>{i + 1}</span>
          </button>
        </li>
      ))}
    </ol>
  )
}

export default function Sidebar({ docs, currentId, onSelect, onNew, onDelete, outline, source, onNote, svg, onHeading, onPage }) {
  const [tab, setTab] = useState(TABS[0])
  const sorted = [...docs].sort((a, b) => b.updated - a.updated)
  return (
    <aside className="sidebar" aria-label="Documents">
      <div className="sidebar-tabs" role="tablist">
        {TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'active' : ''} title={t} onClick={() => setTab(t)}>{t === 'Documents' ? 'Docs' : t}</button>)}
      </div>
      {tab === 'Documents' && <button className="new-doc" aria-label="New document" onClick={onNew}><Plus size={15} /> New document</button>}
      {tab === 'Documents' && (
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
      )}
      {tab === 'Outline' && (outline.length
        ? (
            <ol className="outline" aria-label="Outline">
              {outline.map((h, i) => (
                <li key={`${h.line}-${i}`} style={{ paddingLeft: `${(h.level - 1) * 14}px` }}>
                  <button onClick={() => onHeading(i)}>{h.text}</button>
                </li>
              ))}
            </ol>
          )
        : <p className="sidebar-empty">No headings yet. Start a line with = to add one.</p>)}
      {tab === 'Notes' && (notesOf(source).length
        ? (
            <ol className="outline notes" aria-label="Notes">
              {notesOf(source).map((n) => (
                <li key={n.pos}><button onClick={() => onNote(n.pos)}><span className="note-line">{n.line}</span> {n.text}</button></li>
              ))}
            </ol>
          )
        : <p className="sidebar-empty">No notes yet. Write // and a note anywhere; it won't appear in the PDF.</p>)}
      {tab === 'Pages' && <PageThumbs svg={svg} onPage={onPage} />}
    </aside>
  )
}
