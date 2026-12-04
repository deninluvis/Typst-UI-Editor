import { useState } from 'react'
import { X } from 'lucide-react'
import { MATH_TEMPLATES, SYMBOL_GROUPS } from '../data/math.js'

const TABS = ['Templates', ...SYMBOL_GROUPS.map((g) => g.name)]

export default function MathPanel({ inside, previewSvg, numbering, onTemplate, onSymbol, onNumbering, onClose }) {
  const [tab, setTab] = useState(TABS[0])
  const group = SYMBOL_GROUPS.find((g) => g.name === tab)

  return (
    <section className="math-panel" aria-label="Math palette">
      <div className="math-tabs" role="tablist">
        {TABS.map((name) => (
          <button key={name} role="tab" aria-selected={tab === name} className={tab === name ? 'active' : ''} onClick={() => setTab(name)}>{name}</button>
        ))}
        <label className="math-number"><input type="checkbox" checked={numbering} onChange={(e) => onNumbering(e.target.checked)} /> Number equations</label>
        <button className="tool" title="Close math palette" aria-label="Close math palette" onClick={onClose}><X size={16} /></button>
      </div>
      <div className="math-body">
        <div className="math-grid" role="tabpanel">
          {group
            ? group.symbols.map(([name, glyph]) => (
                <button key={name} className="math-cell" title={name} aria-label={name} onClick={() => onSymbol(name)}>{glyph}</button>
              ))
            : MATH_TEMPLATES.map((tool) => (
                <button key={tool.title} className="math-cell wide" title={tool.title} aria-label={tool.title} onClick={() => onTemplate(tool)}>{tool.label}</button>
              ))}
        </div>
        <div className="math-preview" aria-live="polite">
          {inside && previewSvg
            ? <div dangerouslySetInnerHTML={{ __html: previewSvg }} />
            : <p>{inside ? 'Rendering…' : 'Place the cursor inside $…$ to preview the equation here. Buttons insert a new $…$ when the cursor is outside math.'}</p>}
        </div>
      </div>
    </section>
  )
}
