import { useState } from 'react'
import { X } from 'lucide-react'

// Same look as the math palette: tabs of buttons that insert markup. groups: [{ name, items: [tool] }].
export default function PalettePanel({ label, groups, onTool, onClose }) {
  const [tab, setTab] = useState(groups[0].name)
  const group = groups.find((g) => g.name === tab)
  const close = `Close ${label.toLowerCase()}`
  return (
    <section className="math-panel" aria-label={label}>
      <div className="math-tabs" role="tablist">
        {groups.map(({ name }) => (
          <button key={name} role="tab" aria-selected={tab === name} className={tab === name ? 'active' : ''} onClick={() => setTab(name)}>{name}</button>
        ))}
        <button className="tool" style={{ marginLeft: 'auto' }} title={close} aria-label={close} onClick={onClose}><X size={16} /></button>
      </div>
      <div className="math-body">
        <div className="math-grid" role="tabpanel">
          {group.items.map((tool) => (
            <button key={tool.title} className="math-cell wide palette-cell" title={tool.before + tool.after} aria-label={tool.title} onClick={() => onTool(tool)}>{tool.title}</button>
          ))}
        </div>
      </div>
    </section>
  )
}
