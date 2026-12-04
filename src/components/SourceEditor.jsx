import { TOOLS } from '../data/tools.js'

export default function SourceEditor({ textRef, value, onChange, onTool, onSave }) {
  function onKeyDown(ev) {
    if (!(ev.ctrlKey || ev.metaKey)) return
    const key = ev.key.toLowerCase()
    const tool = TOOLS.find((t) => t.key === key)
    if (tool || key === 's') ev.preventDefault()
    if (tool) onTool(tool)
    if (key === 's') onSave()
  }

  return (
    <textarea
      ref={textRef}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={onKeyDown}
      spellCheck
      aria-label="Typst source"
    />
  )
}
