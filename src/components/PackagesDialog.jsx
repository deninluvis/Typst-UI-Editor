import { useEffect, useRef, useState } from 'react'
import { Plus, X } from 'lucide-react'
import { PACKAGE_INDEX, importLine, latestPackages, searchPackages } from '../lib/packages.js'

const SHOWN = 50

// Typst Universe browser: search the package list and insert an #import line.
export default function PackagesDialog({ open, onInsert, onClose }) {
  const ref = useRef(null)
  const [list, setList] = useState(null)
  const [failed, setFailed] = useState('')
  const [query, setQuery] = useState('')
  useEffect(() => {
    const d = ref.current
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
    if (open && !list) {
      setFailed('')
      fetch(PACKAGE_INDEX)
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
        .then((index) => setList(latestPackages(index)), (e) => setFailed(`Could not load the package list (${e.message}). Check your connection and try again.`))
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const found = list ? searchPackages(list, query) : []

  return (
    <dialog ref={ref} className="setup packages" aria-labelledby="packages-title" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <header>
        <h2 id="packages-title">Packages</h2>
        <button className="tool" aria-label="Close" title="Close" onClick={onClose}><X size={18} /></button>
      </header>
      <input className="packages-search" type="search" placeholder="Search Typst Universe, e.g. cetz, diagram, slides" aria-label="Search packages" value={query} onChange={(e) => setQuery(e.target.value)} />
      <p className="packages-note">
        {failed || (list ? `${found.length} of ${list.length} packages${found.length > SHOWN ? `, showing the first ${SHOWN}` : ''}. A package downloads the first time it is used and then works offline.` : 'Loading the package list…')}
      </p>
      <ul className="packages-list" aria-label="Packages">
        {found.slice(0, SHOWN).map((p) => (
          <li key={p.name}>
            <div className="info">
              <b>{p.name}</b><span>{p.version}</span>
              <p title={p.description}>{p.description}</p>
            </div>
            <button className="tool" title={`Insert ${p.name}`} aria-label={`Insert ${p.name}`} onClick={() => onInsert(importLine(p))}><Plus size={16} /></button>
          </li>
        ))}
      </ul>
    </dialog>
  )
}
