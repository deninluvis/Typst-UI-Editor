import { useState } from 'react'
import { X } from 'lucide-react'
import { DRAW_GROUPS } from '../data/draw.js'

// Same look as the math palette: tabs of buttons that insert drawing and layout markup.
export default function DrawPanel({ onTool, onClose }) {
  const [tab, setTab] = useState(DRAW_GROUPS[0].name)
  const group = DRAW_GROUPS.find((g) => g.name === tab)
  return (
    <section className="math-panel" aria-label="Draw and layout">
      <div className="math-tabs" role="tablist">
        {DRAW_GROUPS.map(({ name }) => (
          <button key={name} role="tab" aria-selected={tab === name} className={tab === name ? 'active' : ''} onClick={() => setTab(name)}>{name}</button>
        ))}
        <button className="tool" style={{ marginLeft: 'auto' }} title="Close draw and layout" aria-label="Close draw and layout" onClick={onClose}><X size={16} /></button>
      </div>
      <div className="math-body">
        <div className="math-grid" role="tabpanel">
          {group.items.map((tool) => (
            <button key={tool.title} className="math-cell wide draw-cell" title={tool.before} aria-label={tool.title} onClick={() => onTool(tool)}>{tool.title}</button>
          ))}
        </div>
      </div>
    </section>
  )
}
