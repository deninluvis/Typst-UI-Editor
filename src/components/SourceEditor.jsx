import { TOOLS } from '../data/tools.js'

export default function SourceEditor({ textRef, value, onChange, onTool }) {
  function onKeyDown(ev) {
    if (!(ev.ctrlKey || ev.metaKey)) return
    const tool = TOOLS.find((t) => t.key === ev.key.toLowerCase())
    if (tool) {
      ev.preventDefault()
      onTool(tool)
    }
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
