import { useEffect, useRef } from 'react'
import { Download, FileUp, Plus, RotateCw, Trash2, Upload, X } from 'lucide-react'
import { fileKind } from '../lib/project.js'

const KIND_NAMES = { image: 'Image', font: 'Font', source: 'Bibliography', data: 'Data', typst: 'Typst', other: 'File' }
const kb = (url) => `${Math.max(1, Math.round((url.length * 3) / 4 / 1024))} KB`

// Project files (shared by every document) and the other documents, each with a button that inserts markup using it.
export default function FilesDialog({ open, files, families, docs, paths, currentId, fontsPending, error, onUpload, onInsert, onDelete, onExport, onImport, onClose }) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  const others = docs.filter((d) => d.id !== currentId)

  return (
    <dialog ref={ref} className="setup files" aria-labelledby="files-title" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <header>
        <h2 id="files-title">Project files</h2>
        <button className="tool" aria-label="Close" title="Close" onClick={onClose}><X size={18} /></button>
      </header>
      <div className="files-actions">
        <button className="primary" onClick={onUpload}><Upload size={16} /> Upload files</button>
        <button className="link" onClick={onExport}><Download size={16} /> Export project (.zip)</button>
        <button className="link" onClick={onImport}><FileUp size={16} /> Import project (.zip)</button>
      </div>
      {error && <p className="setup-warning files-error" role="alert">{error}</p>}
      {fontsPending && (
        <p className="setup-warning">
          New fonts are loaded when the page starts.
          <button className="link" onClick={() => location.reload()}><RotateCw size={14} /> Reload now</button>
        </p>
      )}
      <p className="files-hint">Images, fonts (.ttf, .otf), data (CSV, JSON, YAML, TOML, XML), .bib sources and .typ files. Files are shared by all documents.</p>
      <ul className="files-list" aria-label="Files">
        {Object.keys(files).sort().map((path) => {
          const kind = fileKind(path)
          return (
            <li key={path}>
              <span className={`kind ${kind}`}>{KIND_NAMES[kind]}</span>
              <span className="name" title={path}>{path}{kind === 'font' && families[path] ? ` (${families[path]})` : ''}</span>
              <span className="size">{kb(files[path])}</span>
              <button className="tool" title={`Insert ${path}`} aria-label={`Insert ${path}`} onClick={() => onInsert(path)}><Plus size={16} /></button>
              <button className="tool" title={`Delete ${path}`} aria-label={`Delete ${path}`} onClick={() => onDelete(path)}><Trash2 size={16} /></button>
            </li>
          )
        })}
        {!Object.keys(files).length && <li className="empty">No files yet.</li>}
      </ul>
      {others.length > 0 && (
        <>
          <h3 className="files-sub">Other documents (use with <code>#include</code>)</h3>
          <ul className="files-list" aria-label="Other documents">
            {others.map((d) => (
              <li key={d.id}>
                <span className="kind typst">Document</span>
                <span className="name">{paths[d.id]}</span>
                <button className="tool" title={`Include ${paths[d.id]}`} aria-label={`Include ${paths[d.id]}`} onClick={() => onInsert(paths[d.id])}><Plus size={16} /></button>
              </li>
            ))}
          </ul>
        </>
      )}
    </dialog>
  )
}
