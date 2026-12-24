import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { buildTable, emptyTable } from '../lib/tables.js'

const COLOURS = ['', 'blue', 'green', 'red', 'orange', 'purple', 'gray']
const resize = (cells, rows, cols) => Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => cells[r]?.[c] ?? ''))

export default function TableBuilder({ open, onInsert, onClose }) {
  const ref = useRef(null)
  const [t, setT] = useState(() => emptyTable(3, 3))
  const [sel, setSel] = useState('1,0')
  useEffect(() => {
    const d = ref.current
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  const set = (patch) => setT((old) => ({ ...old, ...patch }))
  const size = (key, v) => {
    const n = Math.max(1, Math.min(Number(v) || 1, 30))
    setT((old) => {
      const next = { ...old, [key]: n }
      return { ...next, cells: resize(old.cells, next.rows, next.cols) }
    })
  }
  const span = sel && t.spans[sel] ? t.spans[sel] : {}
  const setSpan = (key, v) => set({ spans: { ...t.spans, [sel]: { ...span, [key]: Math.max(1, Number(v) || 1) } } })
  const insert = () => { onInsert(buildTable(t)); setT(emptyTable(3, 3)); setSel('1,0') }

  return (
    <dialog ref={ref} className="setup table-builder" aria-labelledby="table-title" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <header>
        <h2 id="table-title">Insert table</h2>
        <button className="tool" aria-label="Close" title="Close" onClick={onClose}><X size={18} /></button>
      </header>
      <div className="setup-grid">
        <fieldset>
          <legend>Size</legend>
          <label>Rows <input type="number" min="1" max="30" value={t.rows} onChange={(e) => size('rows', e.target.value)} /></label>
          <label>Columns <input type="number" min="1" max="30" value={t.cols} onChange={(e) => size('cols', e.target.value)} /></label>
          <label className="check"><input type="checkbox" checked={t.header} onChange={(e) => set({ header: e.target.checked })} /> First row is a header</label>
        </fieldset>
        <fieldset>
          <legend>Style</legend>
          <label>Borders
            <select value={t.stroke} onChange={(e) => set({ stroke: e.target.value })}>
              <option value="all">All</option><option value="horizontal">Horizontal only</option><option value="none">None</option>
            </select>
          </label>
          <label>Header colour
            <select value={t.headerFill} onChange={(e) => set({ headerFill: e.target.value })}>
              {COLOURS.map((c) => <option key={c} value={c}>{c || 'None'}</option>)}
            </select>
          </label>
          <label>Alignment
            <select value={t.align} onChange={(e) => set({ align: e.target.value })}>
              <option value="left">Left</option><option value="center">Centre</option><option value="right">Right</option>
            </select>
          </label>
        </fieldset>
        <fieldset className="wide">
          <legend>Cells</legend>
          <div className="table-grid" style={{ gridTemplateColumns: `repeat(${t.cols}, minmax(70px, 1fr))` }}>
            {t.cells.map((row, r) => row.map((text, c) => (
              <input
                key={`${r},${c}`} aria-label={`Row ${r + 1}, column ${c + 1}`} value={text}
                className={`${sel === `${r},${c}` ? 'selected' : ''} ${t.header && r === 0 ? 'head' : ''}`}
                onFocus={() => setSel(`${r},${c}`)}
                onChange={(e) => set({ cells: t.cells.map((cs, rr) => (rr === r ? cs.map((v, cc) => (cc === c ? e.target.value : v)) : cs)) })}
              />
            )))}
          </div>
          <div className="span-row">
            <span>Selected cell: merge across</span>
            <input type="number" min="1" aria-label="Column span" value={span.colspan ?? 1} onChange={(e) => setSpan('colspan', e.target.value)} />
            <span>columns and down</span>
            <input type="number" min="1" aria-label="Row span" value={span.rowspan ?? 1} onChange={(e) => setSpan('rowspan', e.target.value)} />
            <span>rows. Covered cells are left out.</span>
          </div>
        </fieldset>
        <fieldset className="wide">
          <legend>Figure</legend>
          <label>Caption <input type="text" value={t.caption} placeholder="optional" onChange={(e) => set({ caption: e.target.value })} /></label>
          <label>Label <input type="text" value={t.label} placeholder="e.g. tab:results (reference it with @tab:results)" onChange={(e) => set({ label: e.target.value })} /></label>
        </fieldset>
      </div>
      <footer>
        <button className="link" onClick={onClose}>Cancel</button>
        <button className="primary" onClick={insert}>Insert table</button>
      </footer>
    </dialog>
  )
}
