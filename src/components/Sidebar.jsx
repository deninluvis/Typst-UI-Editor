import { useEffect, useState } from 'react'
import { ChevronDown, ChevronUp, Pin, PinOff, Plus, RotateCcw, Search, Trash2 } from 'lucide-react'
import { docTitle } from '../lib/docs.js'
import { pageBoxes, rasterPage } from '../lib/pages.js'
import { notesOf } from '../lib/notes.js'
import { siblingTarget } from '../lib/sections.js'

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

export default function Sidebar({ docs, currentId, onSelect, onNew, onDelete, bin = [], onRestore, onDeleteForever, pinned = [], onPin, onSearchResult, onMoveSection, outline, source, onNote, svg, onHeading, onPage }) {
  const [tab, setTab] = useState(TABS[0])
  const [query, setQuery] = useState('')
  const [binOpen, setBinOpen] = useState(false)
  const [dragged, setDragged] = useState(null)
  const q = query.trim().toLowerCase()
  const matches = (d) => (q ? d.text.toLowerCase().split(q).length - 1 : 0)
  // pinned first, then newest; while searching only documents that contain the words
  const sorted = [...docs]
    .filter((d) => !q || matches(d))
    .sort((a, b) => pinned.includes(b.id) - pinned.includes(a.id) || b.updated - a.updated)
  return (
    <aside className="sidebar" aria-label="Documents">
      <div className="sidebar-tabs" role="tablist">
        {TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'active' : ''} title={t} onClick={() => setTab(t)}>{t === 'Documents' ? 'Docs' : t}</button>)}
      </div>
      {tab === 'Documents' && <button className="new-doc" aria-label="New document" onClick={onNew}><Plus size={15} /> New document</button>}
      {tab === 'Documents' && (
        <label className="doc-search">
          <Search size={14} />
          <input type="search" placeholder="Search all documents" aria-label="Search all documents" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      )}
      {tab === 'Documents' && (
        <ul>
          {sorted.map((d) => (
            <li key={d.id} className={d.id === currentId ? 'current' : ''}>
              <button className="doc" aria-current={d.id === currentId} onClick={() => (q ? onSearchResult(d.id, query.trim()) : onSelect(d.id))}>
                <span className="doc-title">{pinned.includes(d.id) && <Pin size={11} className="pin-mark" />}{docTitle(d.text)}</span>
                <span className="doc-date">{q ? `${matches(d)} ${matches(d) === 1 ? 'match' : 'matches'}` : new Date(d.updated).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span>
              </button>
              <button className="tool pin" title={pinned.includes(d.id) ? 'Unpin' : 'Pin to the top'} aria-label={`${pinned.includes(d.id) ? 'Unpin' : 'Pin'} ${docTitle(d.text)}`} onClick={() => onPin(d.id)}>
                {pinned.includes(d.id) ? <PinOff size={14} /> : <Pin size={14} />}
              </button>
              <button className="tool delete" title="Move to the bin" aria-label={`Delete ${docTitle(d.text)}`} onClick={() => onDelete(d.id)}>
                <Trash2 size={15} />
              </button>
            </li>
          ))}
          {q && !sorted.length && <li className="sidebar-empty">No document contains "{query.trim()}".</li>}
        </ul>
      )}
      {tab === 'Documents' && bin.length > 0 && (
        <div className="bin">
          <button className="bin-toggle" aria-expanded={binOpen} onClick={() => setBinOpen(!binOpen)}><Trash2 size={14} /> Bin ({bin.length}) <small>kept 30 days</small></button>
          {binOpen && (
            <ul aria-label="Bin">
              {bin.map((d) => (
                <li key={d.id}>
                  <span className="doc"><span className="doc-title">{docTitle(d.text)}</span><span className="doc-date">deleted {new Date(d.deleted).toLocaleDateString()}</span></span>
                  <button className="tool" title="Restore" aria-label={`Restore ${docTitle(d.text)}`} onClick={() => onRestore(d.id)}><RotateCcw size={14} /></button>
                  <button className="tool delete" title="Delete for good" aria-label={`Delete ${docTitle(d.text)} for good`} onClick={() => onDeleteForever(d.id)}><Trash2 size={14} /></button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {tab === 'Outline' && (outline.length
        ? (
            <ol className="outline" aria-label="Outline">
              {outline.map((h, i) => (
                <li
                  key={`${h.line}-${i}`}
                  style={{ paddingLeft: `${(h.level - 1) * 14}px` }}
                  className={dragged !== null ? 'drop-target' : ''}
                  draggable
                  onDragStart={() => setDragged(i)}
                  onDragEnd={() => setDragged(null)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => { if (dragged !== null) onMoveSection(dragged, i); setDragged(null) }}
                >
                  <button className="jump" onClick={() => onHeading(i)} title="Click to jump; drag to move this section">{h.text}</button>
                  <span className="move">
                    <button className="tool" aria-label={`Move ${h.text} up`} title="Move section up" disabled={siblingTarget(source, i, -1) === null} onClick={() => onMoveSection(i, siblingTarget(source, i, -1))}><ChevronUp size={13} /></button>
                    <button className="tool" aria-label={`Move ${h.text} down`} title="Move section down" disabled={siblingTarget(source, i, 1) === null} onClick={() => onMoveSection(i, siblingTarget(source, i, 1))}><ChevronDown size={13} /></button>
                  </span>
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
